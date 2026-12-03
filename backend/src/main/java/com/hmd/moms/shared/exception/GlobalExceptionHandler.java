package com.hmd.moms.shared.exception;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.transaction.TransactionException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.time.Instant;
import java.util.List;

/**
 * Converte qualquer falha em um {@link ApiErrorResponse} com formato único.
 *
 * <p><b>Regra de segurança:</b> exceções inesperadas (5xx) são registradas no log do servidor, mas a resposta
 * contém apenas uma mensagem fixa. Nunca expomos stack trace, nome de classe, SQL ou mensagem interna ao cliente.
 *
 * <p>Estende {@link ResponseEntityExceptionHandler} para que erros padrão do Spring MVC (404, 405, 406, 415...)
 * mantenham o status correto, em vez de serem engolidos pelo tratador genérico de {@link Exception}.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    static final String MSG_INTERNAL = "Erro interno do servidor. Tente novamente mais tarde";
    static final String MSG_UNAVAILABLE = "Serviço temporariamente indisponível. Tente novamente em instantes";

    // ---------------------------------------------------------------- erros de negócio

    @ExceptionHandler(InvalidQueryException.class)
    public ResponseEntity<ApiErrorResponse> handleInvalidQuery(InvalidQueryException exception, HttpServletRequest request) {
        return build(HttpStatus.BAD_REQUEST, exception.getMessage(), request.getRequestURI(), List.of());
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleNotFound(ResourceNotFoundException exception, HttpServletRequest request) {
        return build(HttpStatus.NOT_FOUND, exception.getMessage(), request.getRequestURI(), List.of());
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleConstraintViolation(
            ConstraintViolationException exception,
            HttpServletRequest request
    ) {
        List<ApiErrorResponse.FieldErrorResponse> fieldErrors = exception.getConstraintViolations()
                .stream()
                .map(this::toFieldError)
                .distinct()
                .toList();
        return build(HttpStatus.BAD_REQUEST, "A requisição contém campos inválidos", request.getRequestURI(), fieldErrors);
    }

    // ---------------------------------------------------------------- falhas de infraestrutura

    /**
     * Banco fora do ar ou sem conexão. Sem conexão, a falha costuma chegar como {@link TransactionException}
     * (ao abrir a transação) e não como {@link DataAccessException}; ambas resultam em 503.
     */
    @ExceptionHandler({DataAccessException.class, TransactionException.class})
    public ResponseEntity<ApiErrorResponse> handleDataAccess(Exception exception, HttpServletRequest request) {
        log.error("Falha de acesso ao banco em {}", request.getRequestURI(), exception);
        return build(HttpStatus.SERVICE_UNAVAILABLE, MSG_UNAVAILABLE, request.getRequestURI(), List.of());
    }

    /** Último recurso: qualquer erro não previsto vira 500 com mensagem fixa. */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleUnexpected(Exception exception, HttpServletRequest request) {
        log.error("Erro inesperado em {}", request.getRequestURI(), exception);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, MSG_INTERNAL, request.getRequestURI(), List.of());
    }

    // ---------------------------------------------------------------- erros padrão do Spring MVC

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException exception,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request
    ) {
        List<ApiErrorResponse.FieldErrorResponse> fieldErrors = exception.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(error -> new ApiErrorResponse.FieldErrorResponse(error.getField(), error.getDefaultMessage()))
                .distinct()
                .toList();
        return buildObject(status, headers, "A requisição contém campos inválidos", request, fieldErrors);
    }

    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(
            HandlerMethodValidationException exception,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request
    ) {
        return buildObject(status, headers, "A requisição contém campos inválidos", request, List.of());
    }

    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(
            HttpMessageNotReadableException exception,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request
    ) {
        return buildObject(status, headers,
                "JSON malformado ou valor incompatível com o formato esperado", request, List.of());
    }

    @Override
    protected ResponseEntity<Object> handleTypeMismatch(
            TypeMismatchException exception,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request
    ) {
        String field = exception.getPropertyName() != null ? exception.getPropertyName() : "parâmetro";
        List<ApiErrorResponse.FieldErrorResponse> fieldErrors = List.of(
                new ApiErrorResponse.FieldErrorResponse(field, "formato inválido")
        );
        return buildObject(status, headers, "Um ou mais parâmetros possuem formato inválido", request, fieldErrors);
    }

    @Override
    protected ResponseEntity<Object> handleMissingServletRequestParameter(
            MissingServletRequestParameterException exception,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request
    ) {
        List<ApiErrorResponse.FieldErrorResponse> fieldErrors = List.of(
                new ApiErrorResponse.FieldErrorResponse(exception.getParameterName(), "parâmetro obrigatório ausente")
        );
        return buildObject(status, headers, "Parâmetro obrigatório ausente", request, fieldErrors);
    }

    /**
     * Ponto único por onde passam os demais erros padrão do MVC (404, 405, 406, 415, 400 genéricos...).
     * Ignora o corpo {@code ProblemDetail} do Spring e a mensagem original da exceção, que pode citar detalhes
     * internos, e responde com um texto fixo conforme o status.
     */
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception exception,
            Object body,
            HttpHeaders headers,
            HttpStatusCode statusCode,
            WebRequest request
    ) {
        if (statusCode.is5xxServerError()) {
            log.error("Erro do servidor ({}) em {}", statusCode.value(), pathOf(request), exception);
        }
        return buildObject(statusCode, headers, messageFor(statusCode), request, List.of());
    }

    // ---------------------------------------------------------------- utilitários

    static String messageFor(HttpStatusCode status) {
        return switch (status.value()) {
            case 400 -> "Requisição inválida";
            case 404 -> "Recurso não encontrado";
            case 405 -> "Método HTTP não permitido para este recurso";
            case 406 -> "Formato de resposta não suportado";
            case 413 -> "Requisição grande demais";
            case 415 -> "Tipo de conteúdo não suportado";
            case 503 -> MSG_UNAVAILABLE;
            default -> status.is5xxServerError() ? MSG_INTERNAL : "Não foi possível processar a requisição";
        };
    }

    private ResponseEntity<ApiErrorResponse> build(
            HttpStatus status,
            String message,
            String path,
            List<ApiErrorResponse.FieldErrorResponse> fieldErrors
    ) {
        ApiErrorResponse response = new ApiErrorResponse(
                Instant.now(),
                status.value(),
                status.getReasonPhrase(),
                message,
                path,
                fieldErrors
        );
        return ResponseEntity.status(status).body(response);
    }

    private ResponseEntity<Object> buildObject(
            HttpStatusCode status,
            HttpHeaders headers,
            String message,
            WebRequest request,
            List<ApiErrorResponse.FieldErrorResponse> fieldErrors
    ) {
        HttpStatus resolved = HttpStatus.resolve(status.value());
        ApiErrorResponse response = new ApiErrorResponse(
                Instant.now(),
                status.value(),
                resolved != null ? resolved.getReasonPhrase() : "Error",
                message,
                pathOf(request),
                fieldErrors
        );
        // O corpo do Spring seria application/problem+json; aqui o contrato é o ApiErrorResponse em JSON.
        HttpHeaders responseHeaders = new HttpHeaders();
        if (headers != null) {
            responseHeaders.putAll(headers);
        }
        responseHeaders.remove(HttpHeaders.CONTENT_TYPE);
        responseHeaders.setContentType(org.springframework.http.MediaType.APPLICATION_JSON);
        return ResponseEntity.status(status).headers(responseHeaders).body(response);
    }

    private String pathOf(WebRequest request) {
        if (request instanceof ServletWebRequest servletRequest) {
            return servletRequest.getRequest().getRequestURI();
        }
        return "";
    }

    private ApiErrorResponse.FieldErrorResponse toFieldError(ConstraintViolation<?> violation) {
        String path = violation.getPropertyPath().toString();
        String field = path.contains(".") ? path.substring(path.lastIndexOf('.') + 1) : path;
        return new ApiErrorResponse.FieldErrorResponse(field, violation.getMessage());
    }
}
