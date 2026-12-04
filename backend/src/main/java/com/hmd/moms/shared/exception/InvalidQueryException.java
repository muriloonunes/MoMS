package com.hmd.moms.shared.exception;

/**
 * Parâmetro de consulta inválido do ponto de vista de negócio (por exemplo, período invertido).
 * Resulta em HTTP 400. A mensagem é escrita pela aplicação e pode ser exibida ao cliente.
 */
public class InvalidQueryException extends RuntimeException {

    public InvalidQueryException(String message) {
        super(message);
    }
}
