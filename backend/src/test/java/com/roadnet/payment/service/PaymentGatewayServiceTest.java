package com.roadnet.payment.service;

import com.roadnet.exception.ApiException;
import com.roadnet.currency.service.CurrencyRateService;
import com.roadnet.payment.dto.CreatePaymentIntentRequest;
import com.roadnet.payment.dto.PaymentIntentResponse;
import com.roadnet.payment.model.PaymentIntent;
import com.roadnet.payment.model.PaymentIntentStatus;
import com.roadnet.payment.provider.IntentResult;
import com.roadnet.payment.provider.StripePaymentProvider;
import com.roadnet.payment.repository.PaymentEventRepository;
import com.roadnet.payment.repository.PaymentIntentRepository;
import com.roadnet.repository.TransactionRepository;
import com.roadnet.repository.UserRepository;
import com.roadnet.repository.provider.PayoutRepository;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;

import java.math.BigDecimal;
import java.net.http.HttpClient;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PaymentGatewayServiceTest {

    private final StripePaymentProvider provider =
            new StripePaymentProvider("sk_test_x", "whsec_test", "https://api.stripe.com", mock(HttpClient.class));
    private final PaymentIntentRepository intents = mock(PaymentIntentRepository.class);
    private final PaymentEventRepository events = mock(PaymentEventRepository.class);
    private final UserRepository users = mock(UserRepository.class);
    private final TransactionRepository transactions = mock(TransactionRepository.class);
    private final PayoutRepository payouts = mock(PayoutRepository.class);
    private final WalletLedgerEntryRepository ledger = mock(WalletLedgerEntryRepository.class);
    private final CurrencyRateService rates = mock(CurrencyRateService.class);

    private PaymentGatewayService service() {
        return new PaymentGatewayService(provider, intents, events, users, transactions, payouts, ledger, rates);
    }

    @Test
    void duplicateIdempotencyKeyIsRejectedWithConflict() {
        PaymentIntent existing = new PaymentIntent();
        when(intents.findByUserIdAndIdempotencyKey(7L, "dup-key")).thenReturn(Optional.of(existing));

        CreatePaymentIntentRequest request = new CreatePaymentIntentRequest();
        request.setPurpose("SUBSCRIPTION");
        request.setCurrency("USD");
        request.setAmount(new BigDecimal("9.99"));
        request.setIdempotencyKey("dup-key");

        assertThatThrownBy(() -> service().createIntent(user(), request))
                .isInstanceOf(ApiException.class)
                .extracting(ex -> ((ApiException) ex).getStatus())
                .isEqualTo(HttpStatus.CONFLICT);
        verify(intents).findByUserIdAndIdempotencyKey(7L, "dup-key");
    }

    @Test
    void walletTopUpRequiresRwf() {
        StripePaymentProvider unconfigured =
                new StripePaymentProvider("", "", "https://api.stripe.com", mock(HttpClient.class));
        PaymentGatewayService svc = new PaymentGatewayService(
                unconfigured, intents, events, users, transactions, payouts, ledger, rates);

        CreatePaymentIntentRequest request = new CreatePaymentIntentRequest();
        request.setPurpose("WALLET_TOPUP");
        request.setCurrency("USD");
        request.setAmount(new BigDecimal("10.00"));

        assertThatThrownBy(() -> svc.createIntent(user(), request))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void unconfiguredProviderFailsFastWithServiceUnavailable() {
        StripePaymentProvider unconfigured =
                new StripePaymentProvider("", "", "https://api.stripe.com", mock(HttpClient.class));
        PaymentGatewayService svc = new PaymentGatewayService(
                unconfigured, intents, events, users, transactions, payouts, ledger, rates);

        CreatePaymentIntentRequest request = new CreatePaymentIntentRequest();
        request.setPurpose("SUBSCRIPTION");
        request.setCurrency("USD");
        request.setAmount(new BigDecimal("9.99"));

        assertThatThrownBy(() -> svc.createIntent(user(), request))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
    }

    @Test
    void minorUnitConversionHonoursCurrencyDigits() {
        assertThat(PaymentGatewayService.toMinor(new BigDecimal("12.50"), "USD")).isEqualTo(1250);
        assertThat(PaymentGatewayService.toMinor(new BigDecimal("5000.00"), "RWF")).isEqualTo(5000);
        assertThat(PaymentGatewayService.fractionDigits("RWF")).isZero();
        assertThat(PaymentGatewayService.fractionDigits("USD")).isEqualTo(2);
    }

    @Test
    void providerPayoutStatusMappingCoversLifecycle() {
        assertThat(PaymentGatewayService.mapPayoutStatus("paid")).isEqualTo(com.roadnet.model.provider.PayoutStatus.PAID);
        assertThat(PaymentGatewayService.mapPayoutStatus("failed")).isEqualTo(com.roadnet.model.provider.PayoutStatus.FAILED);
        assertThat(PaymentGatewayService.mapPayoutStatus("canceled")).isEqualTo(com.roadnet.model.provider.PayoutStatus.CANCELLED);
        assertThat(PaymentGatewayService.mapPayoutStatus(null)).isEqualTo(com.roadnet.model.provider.PayoutStatus.PENDING);
    }

    @Test
    void stateHelpers() {
        assertThat(PaymentIntentStatus.valueOf("SUCCEEDED")).isEqualTo(PaymentIntentStatus.SUCCEEDED);
    }

    @Test
    void createIntentLocksFxRateWhenBaseAmountProvided() throws com.roadnet.payment.provider.PaymentProviderException {
        StripePaymentProvider configured = mock(StripePaymentProvider.class);
        when(configured.isConfigured()).thenReturn(true);
        when(configured.name()).thenReturn("STRIPE");
        when(configured.createPaymentIntent(any()))
                .thenReturn(new IntentResult("pi_1", "cs_1", "requires_payment_method"));
        when(intents.findByUserIdAndIdempotencyKey(eq(7L), any())).thenReturn(java.util.Optional.empty());
        when(intents.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(rates.quoteForBase(130000L, "USD"))
                .thenReturn(new CurrencyRateService.Quote("USD", "RWF", 130000L, 10000L,
                        new BigDecimal("13.00000000"), LocalDateTime.now()));

        PaymentGatewayService svc = new PaymentGatewayService(
                configured, intents, events, users, transactions, payouts, ledger, rates);
        CreatePaymentIntentRequest request = new CreatePaymentIntentRequest();
        request.setPurpose("BOOKING");
        request.setCurrency("USD");
        request.setBaseAmountMinor(130000L);
        request.setIdempotencyKey("lock-1");

        PaymentIntentResponse response = svc.createIntent(user(), request);
        assertThat(response).isNotNull();

        ArgumentCaptor<PaymentIntent> captor = ArgumentCaptor.forClass(PaymentIntent.class);
        verify(intents).save(captor.capture());
        PaymentIntent saved = captor.getValue();
        assertThat(saved.getCurrency()).isEqualTo("USD");
        assertThat(saved.getAmountMinor()).isEqualTo(10000L);
        assertThat(saved.getBaseCurrency()).isEqualTo("RWF");
        assertThat(saved.getBaseAmountMinor()).isEqualTo(130000L);
        assertThat(saved.getFxRate()).isEqualByComparingTo("13.00000000");
        assertThat(saved.getFxLockedAt()).isNotNull();
        verify(rates).quoteForBase(130000L, "USD");
    }

    @Test
    void createIntentRequiresAnAmountWhenNoBaseAmountIsGiven() {
        StripePaymentProvider configured = mock(StripePaymentProvider.class);
        when(configured.isConfigured()).thenReturn(true);
        when(intents.findByUserIdAndIdempotencyKey(eq(7L), any())).thenReturn(java.util.Optional.empty());

        PaymentGatewayService svc = new PaymentGatewayService(
                configured, intents, events, users, transactions, payouts, ledger, rates);
        CreatePaymentIntentRequest request = new CreatePaymentIntentRequest();
        request.setPurpose("BOOKING");
        request.setCurrency("USD");

        assertThatThrownBy(() -> svc.createIntent(user(), request))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    private com.roadnet.model.User user() {
        com.roadnet.model.User user = new com.roadnet.model.User();
        user.setId(7L);
        return user;
    }
}