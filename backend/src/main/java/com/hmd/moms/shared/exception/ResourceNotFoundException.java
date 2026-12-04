package com.hmd.moms.shared.exception;

/**
 * Recurso solicitado não existe. Resulta em HTTP 404.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
