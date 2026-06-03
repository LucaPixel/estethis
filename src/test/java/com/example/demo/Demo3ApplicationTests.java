package com.example.demo;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
		"server.ssl.enabled=false",
		"spring.datasource.url=jdbc:h2:mem:context-loads-tests;DB_CLOSE_DELAY=-1",
		"spring.jpa.hibernate.ddl-auto=create-drop"
})
class Demo3ApplicationTests {

	@Test
	void contextLoads() {
	}

}
