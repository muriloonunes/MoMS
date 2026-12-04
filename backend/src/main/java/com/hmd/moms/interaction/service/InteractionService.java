package com.hmd.moms.interaction.service;

import com.hmd.moms.interaction.api.CreateInteractionRequest;
import com.hmd.moms.interaction.api.InteractionResponse;
import com.hmd.moms.interaction.api.StatsResponse;
import com.hmd.moms.interaction.domain.CountItem;
import com.hmd.moms.interaction.domain.EventType;
import com.hmd.moms.interaction.domain.Interaction;
import com.hmd.moms.interaction.domain.NavigationMode;
import com.hmd.moms.interaction.repository.InteractionRepository;
import com.hmd.moms.shared.exception.InvalidQueryException;
import com.hmd.moms.shared.exception.ResourceNotFoundException;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class InteractionService {

    static final int MAX_PAGE_SIZE = 100;
    static final int DEFAULT_STATS_PERIOD_DAYS = 7;
    static final int MAX_STATS_PERIOD_DAYS = 366;
    static final int DEFAULT_STATS_TOP = 10;
    static final int MAX_STATS_TOP = 20;
    private static final int SECTIONS_RANKING_SIZE = 5;

    private final InteractionRepository repository;
    private final Clock clock;

    public InteractionService(InteractionRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @Transactional
    public InteractionResponse register(CreateInteractionRequest request) {
        Interaction interaction = Interaction.create(
                UUID.fromString(request.sessionId()),
                request.eventType(),
                request.screen().trim(),
                normalizeOptional(request.phase()),
                normalizeOptional(request.targetId()),
                request.navigationMode(),
                Instant.now(clock)
        );

        return InteractionResponse.from(repository.save(interaction));
    }

    @Transactional(readOnly = true)
    public InteractionResponse findById(UUID id) {
        return repository.findById(id)
                .map(InteractionResponse::from)
                .orElseThrow(() -> new ResourceNotFoundException("Interação não encontrada"));
    }

    @Transactional(readOnly = true)
    public Page<InteractionResponse> search(
            UUID sessionId,
            EventType eventType,
            NavigationMode navigationMode,
            String screen,
            String phase,
            Instant from,
            Instant to,
            Pageable pageable
    ) {
        validatePeriod(from, to);
        validatePageSize(pageable);

        Specification<Interaction> specification = (root, query, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (sessionId != null) {
                predicates.add(criteriaBuilder.equal(root.get("sessionId"), sessionId));
            }
            if (eventType != null) {
                predicates.add(criteriaBuilder.equal(root.get("eventType"), eventType));
            }
            if (navigationMode != null) {
                predicates.add(criteriaBuilder.equal(root.get("navigationMode"), navigationMode));
            }
            if (screen != null && !screen.isBlank()) {
                predicates.add(criteriaBuilder.equal(root.get("screen"), screen.trim()));
            }
            if (phase != null && !phase.isBlank()) {
                predicates.add(criteriaBuilder.equal(root.get("phase"), phase.trim()));
            }
            if (from != null) {
                predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("occurredAt"), from));
            }
            if (to != null) {
                predicates.add(criteriaBuilder.lessThanOrEqualTo(root.get("occurredAt"), to));
            }

            return criteriaBuilder.and(predicates.toArray(Predicate[]::new));
        };

        // A ordenação é sempre da mais recente para a mais antiga; qualquer "sort" do cliente é ignorado.
        PageRequest sortedPageable = PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                Sort.by(Sort.Direction.DESC, "occurredAt")
        );

        return repository.findAll(specification, sortedPageable).map(InteractionResponse::from);
    }

    /**
     * Estatísticas agregadas de um período. Sem {@code to}, usa o instante atual; sem {@code from},
     * usa os {@value #DEFAULT_STATS_PERIOD_DAYS} dias anteriores a {@code to}. Os rankings são limitados a
     * {@code top} itens para a resposta nunca crescer com o volume de dados.
     */
    @Transactional(readOnly = true)
    public StatsResponse stats(Instant from, Instant to, Integer top) {
        Instant end = to != null ? to : Instant.now(clock);
        Instant start = from != null ? from : end.minus(DEFAULT_STATS_PERIOD_DAYS, ChronoUnit.DAYS);
        int limit = top != null ? top : DEFAULT_STATS_TOP;

        validatePeriod(start, end);
        if (Duration.between(start, end).toDays() > MAX_STATS_PERIOD_DAYS) {
            throw new InvalidQueryException("O período máximo é de " + MAX_STATS_PERIOD_DAYS + " dias");
        }
        if (limit < 1 || limit > MAX_STATS_TOP) {
            throw new InvalidQueryException("top deve estar entre 1 e " + MAX_STATS_TOP);
        }

        Map<EventType, Long> eventsByType = new EnumMap<>(EventType.class);
        for (EventType type : EventType.values()) {
            eventsByType.put(type, 0L);
        }
        for (CountItem item : repository.countByEventType(start, end)) {
            eventsByType.put(EventType.valueOf(item.key()), item.count());
        }

        Map<String, Long> sessionsByNavigationMode = new LinkedHashMap<>();
        for (NavigationMode mode : NavigationMode.values()) {
            sessionsByNavigationMode.put(mode.name(), 0L);
        }
        for (CountItem item : repository.countSessionsByNavigationMode(start, end)) {
            sessionsByNavigationMode.put(item.key(), item.count());
        }

        return new StatsResponse(
                start,
                end,
                repository.countInPeriod(start, end),
                repository.countDistinctSessionsInPeriod(start, end),
                eventsByType,
                sessionsByNavigationMode,
                repository.rankTargets(EventType.SECTION_OPENED, start, end, PageRequest.of(0, SECTIONS_RANKING_SIZE)),
                repository.rankTargets(EventType.STEP_VIEWED, start, end, PageRequest.of(0, limit)),
                repository.rankTargets(EventType.GLOSSARY_OPENED, start, end, PageRequest.of(0, limit))
        );
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private void validatePeriod(Instant from, Instant to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new InvalidQueryException("from deve ser anterior ou igual a to");
        }
    }

    private void validatePageSize(Pageable pageable) {
        if (pageable.getPageSize() > MAX_PAGE_SIZE) {
            throw new InvalidQueryException("size deve ser no máximo " + MAX_PAGE_SIZE);
        }
    }
}
