package com.example.finance.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI financeOpenApi() {
        return new OpenAPI().info(new Info()
                .title("Yahoo Finance API Explorer")
                .description("Spring Boot integration layer exposing normalized Yahoo Finance data. " +
                        "The only backend permitted to call Yahoo Finance directly; the Angular frontend " +
                        "consumes these REST contracts exclusively.")
                .version("v1")
                .contact(new Contact().name("Finance API Explorer")));
    }
}
