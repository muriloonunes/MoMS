package com.hmd.moms.interaction.service;

import com.hmd.moms.interaction.api.StatsResponse;
import com.hmd.moms.interaction.domain.CountItem;
import com.hmd.moms.interaction.domain.EventType;
import com.hmd.moms.interaction.repository.InteractionRepository;
import com.hmd.moms.shared.exception.InvalidQueryException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InteractionStatsServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-02T12:00:00Z");

    @Mock
    private InteractionRepository repository;

    private InteractionService service;

    @BeforeEach
    void setUp() {
        service = new InteractionService(repository, Clock.fixed(NOW, ZoneOffset.UTC));
        lenient().when(repository.countByEventType(any(), any())).thenReturn(List.of());
        lenient().when(repository.countSessionsByNavigationMode(any(), any())).thenReturn(List.of());
        lenient().when(repository.rankTargets(any(), any(), any(), any())).thenReturn(List.of());
    }

    @Test
    void deveUsarUltimos7DiasQuandoPeriodoNaoForInformado() {
        StatsResponse stats = service.stats(null, null, null);

        assertEquals(NOW, stats.to());
        assertEquals(Instant.parse("2026-11-25T12:00:00Z"), stats.from());
    }

    @Test
    void devePreencherComZeroOsTiposDeEventoSemOcorrencias() {
        Instant from = Instant.parse("2026-12-01T00:00:00Z");
        when(repository.countByEventType(eq(from), eq(NOW)))
                .thenReturn(List.of(new CountItem("STEP_VIEWED", 12), new CountItem("SECTION_OPENED", 3)));
        when(repository.countSessionsByNavigationMode(eq(from), eq(NOW)))
                .thenReturn(List.of(new CountItem("GUIDED", 5), new CountItem("UNSPECIFIED", 2)));

        StatsResponse stats = service.stats(from, null, null);

        assertEquals(EventType.values().length, stats.eventsByType().size());
        assertEquals(12L, stats.eventsByType().get(EventType.STEP_VIEWED));
        assertEquals(3L, stats.eventsByType().get(EventType.SECTION_OPENED));
        assertEquals(0L, stats.eventsByType().get(EventType.TRAIL_COMPLETED));
        assertEquals(5L, stats.sessionsByNavigationMode().get("GUIDED"));
        assertEquals(0L, stats.sessionsByNavigationMode().get("FREE"));
        assertEquals(2L, stats.sessionsByNavigationMode().get("UNSPECIFIED"));
    }

    @Test
    void deveLimitarOsRankingsAoTopSolicitado() {
        service.stats(null, null, 3);

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(repository).rankTargets(eq(EventType.STEP_VIEWED), any(), any(), captor.capture());
        assertEquals(3, captor.getValue().getPageSize());
    }

    @Test
    void deveRejeitarTopForaDoIntervalo() {
        assertThrows(InvalidQueryException.class, () -> service.stats(null, null, 0));
        assertThrows(InvalidQueryException.class, () -> service.stats(null, null, 21));
        verifyNoInteractions(repository);
    }

    @Test
    void deveRejeitarPeriodoInvertido() {
        Instant from = Instant.parse("2026-12-03T00:00:00Z");
        Instant to = Instant.parse("2026-12-01T00:00:00Z");

        assertThrows(InvalidQueryException.class, () -> service.stats(from, to, null));
        verifyNoInteractions(repository);
    }

    @Test
    void deveRejeitarPeriodoMaiorQueOMaximo() {
        Instant from = NOW.minusSeconds(60L * 60 * 24 * 400);

        InvalidQueryException exception = assertThrows(InvalidQueryException.class,
                () -> service.stats(from, NOW, null));

        assertEquals("O período máximo é de 366 dias", exception.getMessage());
        verifyNoInteractions(repository);
    }
}
