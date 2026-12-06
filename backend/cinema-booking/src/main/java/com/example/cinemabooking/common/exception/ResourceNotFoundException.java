package com.example.cinemabooking.common.exception;

public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String resourceName, Object id) {
        super(resourceName + " không tồn tại với id = " + id);
    }
}
