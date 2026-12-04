package com.hmd.moms.interaction.api;

import com.hmd.moms.interaction.domain.CountItem;
import com.hmd.moms.interaction.domain.EventType;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * Resumo agregado das interações em um período. Nunca contém registros individuais:
 * apenas totais e rankings limitados ({@code top} itens).
 */
public record StatsResponse(
        Instant from,
        Instant to,
        long totalEvents,
        long distinctSessions,
        Map<EventType, Long> eventsByType,
        Map<String, Long> sessionsByNavigationMode,
        List<CountItem> sectionsOpened,
        List<CountItem> topSteps,
        List<CountItem> topGlossaryTerms
) {
}
