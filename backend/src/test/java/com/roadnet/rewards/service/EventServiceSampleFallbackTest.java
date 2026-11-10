package com.roadnet.rewards.service;

import com.roadnet.exception.ApiException;
import com.roadnet.service.AccessFormulaService;
import com.roadnet.rewards.model.RoadEvent;
import com.roadnet.rewards.repository.EventBookingRepository;
import com.roadnet.rewards.repository.RoadEventRepository;
import com.roadnet.rewards.repository.SeatHoldRepository;
import com.roadnet.rewards.repository.WalletLedgerEntryRepository;
import com.roadnet.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * The events grid falls back to a static catalogue when the live feed is
 * unreachable; those cards carry slug ids like {@code sample-event-rooftop-mixer}.
 * A booking for one used to fail at the {@code Long} path-variable boundary with
 * "Invalid value for 'eventId'". These tests pin the replacement behaviour: a
 * numeric id passes straight through, and a sample slug maps to a durable Road
 * Event that is created once and reused — never a 400.
 */
class EventServiceSampleFallbackTest {

    private final UserRepository userRepository = mock(UserRepository.class);
    private final RoadEventRepository eventRepository = mock(RoadEventRepository.class);
    private final EventBookingRepository bookingRepository = mock(EventBookingRepository.class);
    private final WalletLedgerEntryRepository ledgerRepository = mock(WalletLedgerEntryRepository.class);
    private final SeatHoldRepository holdRepository = mock(SeatHoldRepository.class);
    private final RewardsCoreService core = mock(RewardsCoreService.class);
    private final AccessFormulaService accessFormula = mock(AccessFormulaService.class);

    private EventService service() {
        return new EventService(userRepository, eventRepository, bookingRepository, ledgerRepository,
                core, accessFormula, holdRepository);
    }

    @Test
    void aNumericIdPassesStraightThrough() {
        assertThat(service().resolveEventId("50")).isEqualTo(50L);
        verify(eventRepository, never()).save(any(RoadEvent.class));
    }

    @Test
    void aSampleSlugIsMappedToADurableEvent() {
        String slug = "sample-event-rooftop-mixer";
        when(eventRepository.findByQrSecret("sample:" + slug)).thenReturn(Optional.empty());
        AtomicReference<RoadEvent> saved = new AtomicReference<>();
        when(eventRepository.save(any(RoadEvent.class))).thenAnswer(invocation -> {
            RoadEvent e = invocation.getArgument(0);
            e.setId(77L);
            saved.set(e);
            return e;
        });

        Long id = service().resolveEventId(slug);

        assertThat(id).isEqualTo(77L);
        assertThat(saved.get().getTitle()).isEqualTo("Rooftop Mixer");
        assertThat(saved.get().getQrSecret())
                .as("the slug doubles as the unique key so a retry reuses the row")
                .isEqualTo("sample:" + slug);
        assertThat(saved.get().isActive()).isTrue();
    }

    @Test
    void anAlreadyMaterialisedSampleEventIsReusedNotDuplicated() {
        String slug = "sample-event-rooftop-mixer";
        RoadEvent existing = new RoadEvent();
        existing.setId(88L);
        existing.setQrSecret("sample:" + slug);
        when(eventRepository.findByQrSecret("sample:" + slug)).thenReturn(Optional.of(existing));

        assertThat(service().resolveEventId(slug)).isEqualTo(88L);
        verify(eventRepository, never()).save(any(RoadEvent.class));
    }

    @Test
    void anUnknownNonNumericIdIsNotFoundRatherThanAConversionError() {
        assertThatThrownBy(() -> service().resolveEventId("not-an-event"))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void aBlankIdIsNotFound() {
        assertThatThrownBy(() -> service().resolveEventId("  "))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }
}
