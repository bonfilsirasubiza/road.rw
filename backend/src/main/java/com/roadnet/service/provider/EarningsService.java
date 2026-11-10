package com.roadnet.service.provider;

import com.roadnet.dto.provider.EarningsResponse;
import com.roadnet.dto.provider.PayoutResponse;
import com.roadnet.exception.ApiException;
import com.roadnet.model.User;
import com.roadnet.model.provider.Booking;
import com.roadnet.model.provider.BookingStatus;
import com.roadnet.model.provider.Payout;
import com.roadnet.model.provider.PayoutStatus;
import com.roadnet.payment.provider.PayoutResult;
import com.roadnet.payment.service.PaymentGatewayService;
import com.roadnet.repository.provider.BookingRepository;
import com.roadnet.repository.provider.ListingRepository;
import com.roadnet.repository.provider.PayoutRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class EarningsService {

    private static final BigDecimal PLATFORM_FEE_RATE = new BigDecimal("0.10");

    private final BookingRepository bookingRepository;
    private final ListingRepository listingRepository;
    private final PayoutRepository payoutRepository;
    private final PaymentGatewayService paymentGatewayService;

    public EarningsService(BookingRepository bookingRepository,
                           ListingRepository listingRepository,
                           PayoutRepository payoutRepository,
                           PaymentGatewayService paymentGatewayService) {
        this.bookingRepository = bookingRepository;
        this.listingRepository = listingRepository;
        this.payoutRepository = payoutRepository;
        this.paymentGatewayService = paymentGatewayService;
    }

    @Transactional(readOnly = true)
    public EarningsResponse summary(User user) {
        List<Payout> payouts = payoutRepository.findByProviderUserIdOrderByRequestedAtDesc(user.getId());
        BigDecimal totalPaidOut = payouts.stream()
                .filter(p -> p.getStatus() == PayoutStatus.PAID)
                .map(Payout::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal heldByPending = payouts.stream()
                .filter(p -> p.getStatus() == PayoutStatus.PENDING)
                .map(Payout::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal gross = bookingRepository.findByProviderUserIdAndStatus(user.getId(), BookingStatus.COMPLETED)
                .stream()
                .map(this::priceOf)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal fees = gross.multiply(PLATFORM_FEE_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal net = gross.subtract(fees);
        BigDecimal available = net.subtract(totalPaidOut).subtract(heldByPending).max(BigDecimal.ZERO);

        EarningsResponse response = new EarningsResponse();
        response.setTotalGross(gross.setScale(2, RoundingMode.HALF_UP));
        response.setTotalFees(fees);
        response.setTotalPaidOut(totalPaidOut);
        response.setAvailableBalance(available);
        response.setCurrency("USD");
        response.setPayouts(payouts.stream().map(this::toResponse).toList());
        return response;
    }

    @Transactional
    public PayoutResponse requestPayout(User user) {
        EarningsResponse current = summary(user);
        if (current.getAvailableBalance().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException("No available balance to withdraw", HttpStatus.CONFLICT);
        }
        Payout payout = new Payout();
        payout.setProviderUserId(user.getId());
        payout.setAmount(current.getAvailableBalance());
        payout.setCurrency(current.getCurrency());
        payout.setStatus(PayoutStatus.PENDING);
        payout = payoutRepository.save(payout);

        if (!paymentGatewayService.isConfigured()) {
            throw new ApiException(
                    "Payouts are not configured. Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET "
                            + "to enable real payouts.",
                    HttpStatus.SERVICE_UNAVAILABLE);
        }
        PayoutResult result = paymentGatewayService.executePayout(
                user.getId(), payout.getAmount(), payout.getCurrency(), payout.getId());
        payout.setProviderPayoutId(result.providerPayoutId());
        payout.setProviderName("stripe");
        payout.setStatus(PaymentGatewayService.mapPayoutStatus(result.providerStatus()));
        return toResponse(payoutRepository.save(payout));
    }

    private BigDecimal priceOf(Booking booking) {
        return listingRepository.findById(booking.getListingId())
                .map(l -> l.getPrice() == null ? BigDecimal.ZERO : l.getPrice())
                .orElse(BigDecimal.ZERO);
    }

    private PayoutResponse toResponse(Payout payout) {
        PayoutResponse response = new PayoutResponse();
        response.setId(payout.getId());
        response.setAmount(payout.getAmount());
        response.setCurrency(payout.getCurrency());
        response.setStatus(payout.getStatus() == null ? null : payout.getStatus().name());
        response.setRequestedAt(payout.getRequestedAt() == null ? null : payout.getRequestedAt().toString());
        response.setPaidOutAt(payout.getPaidOutAt() == null ? null : payout.getPaidOutAt().toString());
        return response;
    }
}