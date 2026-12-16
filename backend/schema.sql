CREATE DATABASE IF NOT EXISTS glucose_tracker
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE glucose_tracker;

CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255),
    signup_method ENUM('EMAIL', 'GOOGLE') DEFAULT 'EMAIL',
    is_email_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS food_data (
    food_id INT AUTO_INCREMENT PRIMARY KEY,
    food_name VARCHAR(255) NOT NULL DEFAULT '',
    food_date DATE NOT NULL,
    food_time TIME NULL,
    calories INT NULL,
    notes VARCHAR(500) NULL,
    food_category VARCHAR(255) NULL,
    meal_type INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS food_user_mapping (
    user_id INT NOT NULL,
    food_id INT NOT NULL,
    PRIMARY KEY (user_id, food_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (food_id) REFERENCES food_data(food_id)
);

CREATE TABLE IF NOT EXISTS food_category_mapping (
    food_category_mapping_id INT AUTO_INCREMENT PRIMARY KEY,
    food_id INT NOT NULL,
    reference_id INT NOT NULL,
    FOREIGN KEY (food_id) REFERENCES food_data(food_id),
    FOREIGN KEY (reference_id) REFERENCES reference_table(reference_id)
);

CREATE TABLE IF NOT EXISTS exercise_data (
    exercise_id INT AUTO_INCREMENT PRIMARY KEY,
    exercise_date DATE NOT NULL,
    exercise_time TIME NULL,
    exercise_type_id INT NULL,
    duration_minutes INT NULL,
    calories_burned INT NULL,
    notes VARCHAR(500) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS exercise_user_mapping (
    exercise_id INT NOT NULL PRIMARY KEY,
    user_id INT NOT NULL,
    FOREIGN KEY (exercise_id) REFERENCES exercise_data(exercise_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE IF NOT EXISTS weight_data (
    weight_id INT AUTO_INCREMENT PRIMARY KEY,
    weight_date DATE NOT NULL,
    weight_value DECIMAL(5, 2) NOT NULL,
    weight_unit ENUM('kg', 'lb') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS weight_user_mapping (
    weight_id INT NOT NULL PRIMARY KEY,
    user_id INT NOT NULL,
    FOREIGN KEY (weight_id) REFERENCES weight_data(weight_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);
