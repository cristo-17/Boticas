package com.botica.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * Permite a un ADMINISTRADOR alternar su sesión activa entre MOSTRADOR
 * (rol efectivo TECNICO, sin acceso a gestión) y GESTION (rol efectivo ADMINISTRADOR).
 */
public record CambiarModoRequest(
        @NotBlank(message = "modo es obligatorio")
        @Pattern(regexp = "MOSTRADOR|GESTION", message = "El modo debe ser MOSTRADOR o GESTION")
        String modo
) {
}
