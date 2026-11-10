package com.roadnet.config;

import com.roadnet.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class RequestLoggingInterceptor implements HandlerInterceptor {

    private static final Logger log = LoggerFactory.getLogger(RequestLoggingInterceptor.class);

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        request.setAttribute("startTime", System.currentTimeMillis());
        return true;
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response,
                                Object handler, Exception ex) {
        long duration = System.currentTimeMillis() - (long) request.getAttribute("startTime");
        String userId = "";
        try {
            Long id = CurrentUser.get().getId();
            userId = id != null ? String.valueOf(id) : "";
        } catch (Exception ignored) {
        }
        if (response.getStatus() >= 400 || duration > 2000) {
            log.warn("{} {} {}ms status={} user={}",
                    request.getMethod(), request.getRequestURI(),
                    duration, response.getStatus(), userId);
        }
    }
}
