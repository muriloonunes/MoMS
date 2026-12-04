package com.hmd.moms.interaction.repository;

import com.hmd.moms.interaction.domain.CountItem;
import com.hmd.moms.interaction.domain.EventType;
import com.hmd.moms.interaction.domain.Interaction;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface InteractionRepository extends JpaRepository<Interaction, UUID>, JpaSpecificationExecutor<Interaction> {

    @Query("""
            select count(i) from Interaction i
            where i.occurredAt >= :from and i.occurredAt <= :to
            """)
    long countInPeriod(@Param("from") Instant from, @Param("to") Instant to);

    @Query("""
            select count(distinct i.sessionId) from Interaction i
            where i.occurredAt >= :from and i.occurredAt <= :to
            """)
    long countDistinctSessionsInPeriod(@Param("from") Instant from, @Param("to") Instant to);

    @Query("""
            select new com.hmd.moms.interaction.domain.CountItem(cast(i.eventType as string), count(i))
            from Interaction i
            where i.occurredAt >= :from and i.occurredAt <= :to
            group by i.eventType
            """)
    List<CountItem> countByEventType(@Param("from") Instant from, @Param("to") Instant to);

    /**
     * Conta quantas sessões distintas (visitas) utilizaram cada modo de navegação no período.
     */
    @Query("""
            select new com.hmd.moms.interaction.domain.CountItem(
                coalesce(cast(i.navigationMode as string), 'UNSPECIFIED'), count(distinct i.sessionId))
            from Interaction i
            where i.occurredAt >= :from and i.occurredAt <= :to
            group by i.navigationMode
            """)
    List<CountItem> countSessionsByNavigationMode(@Param("from") Instant from, @Param("to") Instant to);

    /**
     * Ranking de alvos de um tipo de evento, do mais para o menos frequente.
     * O tamanho do {@link Pageable} limita o número de linhas devolvidas.
     */
    @Query("""
            select new com.hmd.moms.interaction.domain.CountItem(i.targetId, count(i))
            from Interaction i
            where i.eventType = :eventType
              and i.targetId is not null
              and i.occurredAt >= :from and i.occurredAt <= :to
            group by i.targetId
            order by count(i) desc, i.targetId asc
            """)
    List<CountItem> rankTargets(
            @Param("eventType") EventType eventType,
            @Param("from") Instant from,
            @Param("to") Instant to,
            Pageable limit
    );
}
