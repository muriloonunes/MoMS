package com.hmd.moms.interaction.service;

import com.hmd.moms.interaction.api.CreateInteractionRequest;
import com.hmd.moms.interaction.api.InteractionResponse;
import com.hmd.moms.interaction.domain.EventType;
import com.hmd.moms.interaction.domain.Interaction;
import com.hmd.moms.interaction.repository.InteractionRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class InteractionService {

    private static final int MAX_PAGE_SIZE = 100;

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
                Instant.now(clock)
        );

        return InteractionResponse.from(repository.save(interaction));
    }

    @Transactional(readOnly = true)
    public Page<InteractionResponse> search(
            UUID sessionId,
            EventType eventType,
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

        PageRequest sortedPageable = PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                Sort.by(Sort.Direction.DESC, "occurredAt")
        );

        return repository.findAll(specification, sortedPageable).map(InteractionResponse::from);
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private void validatePeriod(Instant from, Instant to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new IllegalArgumentException("from deve ser anterior ou igual a to");
        }
    }

    private void validatePageSize(Pageable pageable) {
        if (pageable.getPageSize() > MAX_PAGE_SIZE) {
            throw new IllegalArgumentException("size deve ser no máximo " + MAX_PAGE_SIZE);
        }
    }
}
