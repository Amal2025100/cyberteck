fun main() {
    val password = "secret123"
    val userInput = readLine()
    
    // SQL Injection vulnerability
    val query = "SELECT * FROM users WHERE name = '" + userInput + "'"
    println(query)
    
    // Hardcoded secret
    val apiKey = "sk_test_1234567890abcdef"
    
    // Insecure random
    val random = Math.random()
    
    println("Hello World")
}
