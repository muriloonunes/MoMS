package com.hmd.moms.interaction.api;

import com.hmd.moms.interaction.domain.EventType;
import com.hmd.moms.interaction.domain.NavigationMode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateInteractionRequest(
        @NotBlank(message = "sessionId é obrigatório")
        @Pattern(
                regexp = "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$",
                message = "sessionId deve ser um UUID válido"
        )
        String sessionId,

        @NotNull(message = "eventType é obrigatório")
        EventType eventType,

        @NotBlank(message = "screen é obrigatória")
        @Size(max = 80, message = "screen deve ter no máximo 80 caracteres")
        String screen,

        @Size(max = 80, message = "phase deve ter no máximo 80 caracteres")
        String phase,

        @Size(max = 120, message = "targetId deve ter no máximo 120 caracteres")
        String targetId,

        NavigationMode navigationMode
) {
}
