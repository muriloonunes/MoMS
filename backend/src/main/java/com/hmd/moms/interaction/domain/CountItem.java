package com.hmd.moms.interaction.domain;

/**
 * Par (chave, contagem) devolvido pelas consultas agregadas de estatísticas.
 */
public record CountItem(String key, long count) {
}
