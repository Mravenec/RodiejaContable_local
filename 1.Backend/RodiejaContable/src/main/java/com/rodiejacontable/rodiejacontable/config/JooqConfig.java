package com.rodiejacontable.rodiejacontable.config;

import org.jooq.conf.Settings;
import org.jooq.impl.DefaultConfiguration;
import org.springframework.boot.autoconfigure.jooq.DefaultConfigurationCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Generated jOOQ tables are bound to schema {@code sistema_vehicular}.
 * Local environments use separate Docker databases
 * ({@code sistema_vehicular_development}, {@code _stage}, {@code _uat})
 * via the JDBC URL. Disable schema rendering so SQL uses the connection catalog.
 */
@Configuration
public class JooqConfig {

    @Bean
    public DefaultConfigurationCustomizer jooqConfigurationCustomizer() {
        return (DefaultConfiguration configuration) -> {
            Settings settings = configuration.settings();
            settings.withRenderSchema(false);
            settings.withRenderCatalog(false);
        };
    }
}
