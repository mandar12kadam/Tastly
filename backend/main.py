from fastapi import FastAPI, HTTPException, status, Request
from fastapi.middleware.cors import CORSMiddleware
from database import get_db
from schemas import (
    UserSignup, UserLogin,
    FitnessProfile, WorkoutLog, CalorieLog,
    BudgetSet, BudgetExpense,
    MealPlanSave, MyPlanSave,
)
from auth import hash_password, verify_password
import json

app = FastAPI(title="TASTLY API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ══════════════════════════════════════════════════════
#  DB STARTUP — create tables if missing
# ══════════════════════════════════════════════════════
@app.on_event("startup")
def ensure_tables():
    db = get_db()
    cursor = db.cursor()

    # ── users ─────────────────────────────────────────────────
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id         INT AUTO_INCREMENT PRIMARY KEY,
            fullName   VARCHAR(120) NOT NULL,
            email      VARCHAR(255) NOT NULL UNIQUE,
            password   VARCHAR(255) NOT NULL,
            diet       VARCHAR(30)  NOT NULL DEFAULT 'both',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # ── recipes ───────────────────────────────────────────────
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS recipes (
            id                   INT AUTO_INCREMENT PRIMARY KEY,
            name                 VARCHAR(200) NOT NULL,
            description          TEXT,
            category             VARCHAR(50)  NOT NULL DEFAULT 'quick',
            diet                 VARCHAR(30)  NOT NULL DEFAULT 'both',
            cook_time_minutes    INT,
            calories_per_serving INT,
            servings             INT,
            difficulty           VARCHAR(20)  DEFAULT 'easy',
            image_url            VARCHAR(500),
            ingredients          LONGTEXT,
            instructions         LONGTEXT,
            created_at           DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # ── favourite_recipes ──────────────────────────────────────
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS favourite_recipes (
            id         INT AUTO_INCREMENT PRIMARY KEY,
            user_id    INT NOT NULL,
            recipe_id  INT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY uq_fav (user_id, recipe_id),
            FOREIGN KEY (user_id)   REFERENCES users(id)   ON DELETE CASCADE,
            FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE
        )
    """)

    # ── fitness_profiles ───────────────────────────────────────
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS fitness_profiles (
            id                   INT AUTO_INCREMENT PRIMARY KEY,
            user_id              INT NOT NULL UNIQUE,
            sex                  VARCHAR(10)    NOT NULL,
            age                  INT            NOT NULL,
            current_weight       DECIMAL(6,2)   NOT NULL,
            height               DECIMAL(6,2)   NOT NULL,
            desired_weight       DECIMAL(6,2)   NOT NULL,
            activity_factor      DECIMAL(4,3)   NOT NULL,
            goal_type            VARCHAR(20)    NOT NULL,
            bmr                  INT            NOT NULL,
            tdee                 INT            NOT NULL,
            daily_calorie_target INT            NOT NULL,
            estimated_weeks      INT            NOT NULL,
            bmi                  DECIMAL(5,2)   NOT NULL,
            created_at           DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at           DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    """)

    # ── workout_logs ───────────────────────────────────────────
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS workout_logs (
            id               INT AUTO_INCREMENT PRIMARY KEY,
            user_id          INT          NOT NULL,
            workout_date     DATE         NOT NULL,
            workout_type     VARCHAR(100) NOT NULL,
            duration_minutes INT,
            notes            TEXT,
            created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            INDEX idx_wl_user (user_id),
            INDEX idx_wl_date (workout_date)
        )
    """)

    # ── calorie_logs ───────────────────────────────────────────
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS calorie_logs (
            id         INT AUTO_INCREMENT PRIMARY KEY,
            user_id    INT          NOT NULL,
            log_date   DATE         NOT NULL,
            food_name  VARCHAR(200) NOT NULL,
            calories   INT          NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            INDEX idx_cl_user (user_id),
            INDEX idx_cl_date (log_date)
        )
    """)

    # ── meal_plans ─────────────────────────────────────────────
    # Smart/generated meal plan (from fitness goal). One per user.
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS meal_plans (
            id               INT AUTO_INCREMENT PRIMARY KEY,
            user_id          INT            NOT NULL UNIQUE,
            direction        VARCHAR(20)    NOT NULL,
            target_calories  INT            NOT NULL,
            protein_g        INT            NOT NULL,
            carbs_g          INT            NOT NULL,
            fats_g           INT            NOT NULL,
            tdee             INT            NOT NULL,
            bmi              DECIMAL(5,2)   NOT NULL,
            weeks            INT            NOT NULL,
            meals_json       LONGTEXT       NOT NULL,
            created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            weight_delta     DECIMAL(5,2) NOT NULL DEFAULT 0,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    """)

    # ── my_plans ───────────────────────────────────────────────
    # User's custom weekly meal schedule. One row per user.
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS my_plans (
            id         INT AUTO_INCREMENT PRIMARY KEY,
            user_id    INT      NOT NULL UNIQUE,
            plans_json LONGTEXT NOT NULL,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    """)

    # ── user_budgets ───────────────────────────────────────────
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS user_budgets (
            id             INT AUTO_INCREMENT PRIMARY KEY,
            user_id        INT            NOT NULL UNIQUE,
            monthly_budget DECIMAL(10,2)  NOT NULL DEFAULT 0,
            created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at     DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    """)

    # ── budget_expenses ────────────────────────────────────────
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS budget_expenses (
            id           INT AUTO_INCREMENT PRIMARY KEY,
            user_id      INT            NOT NULL,
            category     VARCHAR(50)    NOT NULL,
            description  VARCHAR(255)   NOT NULL,
            amount       DECIMAL(10,2)  NOT NULL,
            expense_date DATE           NOT NULL,
            created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            INDEX idx_be_user (user_id),
            INDEX idx_be_date (expense_date)
        )
    """)

    db.commit()
    cursor.close()
    db.close()


# ══════════════════════════════════════════════════════
#  HEALTH
# ══════════════════════════════════════════════════════
@app.get("/")
def root():
    return {"status": "TASTLY Backend is running 🚀"}

@app.get("/health")
def health():
    return {"status": "ok"}


# ══════════════════════════════════════════════════════
#  AUTH — SIGNUP
# ══════════════════════════════════════════════════════
@app.post("/signup", status_code=status.HTTP_201_CREATED)
def signup(user: UserSignup):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT id FROM users WHERE email = %s", (user.email,))
        if cursor.fetchone():
            raise HTTPException(status_code=400, detail="Email already registered")
        hashed = hash_password(user.password)
        cursor.execute(
            "INSERT INTO users (fullName, email, password, diet) VALUES (%s, %s, %s, %s)",
            (user.fullName, user.email, hashed, user.diet)
        )
        db.commit()
        return {"message": "Account created successfully"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Signup failed: {str(e)}")
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  AUTH — LOGIN
# ══════════════════════════════════════════════════════
@app.post("/login")
def login(data: UserLogin):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute(
            "SELECT id, fullName, email, diet, password FROM users WHERE email = %s",
            (data.email,)
        )
        user = cursor.fetchone()
        if not user or not verify_password(data.password, user["password"]):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        return {
            "message": "Login successful",
            "user": {
                "id":       user["id"],
                "fullName": user["fullName"],
                "email":    user["email"],
                "diet":     user["diet"],
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Login failed: {str(e)}")
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  USERS (admin)
# ══════════════════════════════════════════════════════
@app.get("/users")
@app.get("/admin/users")
def get_all_users():
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT id, fullName, email, diet, created_at FROM users ORDER BY id DESC")
        rows = cursor.fetchall()
        for r in rows:
            if r.get("created_at"): r["created_at"] = str(r["created_at"])
        return rows
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  USERS — UPDATE PROFILE
# ══════════════════════════════════════════════════════
@app.put("/users/{user_id}")
def update_user(user_id: int, data: dict):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT id FROM users WHERE id = %s", (user_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="User not found")
        allowed = {k: v for k, v in data.items() if k in ("fullName", "diet")}
        if not allowed:
            raise HTTPException(status_code=400, detail="No valid fields to update")
        set_clause = ", ".join(f"{k} = %s" for k in allowed)
        values = list(allowed.values()) + [user_id]
        cursor.execute(f"UPDATE users SET {set_clause} WHERE id = %s", values)
        db.commit()
        cursor.execute("SELECT id, fullName, email, diet FROM users WHERE id = %s", (user_id,))
        return {"message": "Profile updated", "user": cursor.fetchone()}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Update failed: {str(e)}")
    finally:
        cursor.close(); db.close()

# ══════════════════════════════════════════════════════
#  USERS — CHANGE PASSWORD
# ══════════════════════════════════════════════════════
@app.put("/users/{user_id}/password")
def change_password(user_id: int, data: dict):
    current_password = data.get("current_password")
    new_password     = data.get("new_password")

    if not current_password or not new_password:
        raise HTTPException(status_code=400, detail="Both current and new password are required")
    if len(new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters")

    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT password FROM users WHERE id = %s", (user_id,))
        user = cursor.fetchone()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        if not verify_password(current_password, user["password"]):
            raise HTTPException(status_code=401, detail="Current password is incorrect")

        cursor.execute(
            "UPDATE users SET password = %s WHERE id = %s",
            (hash_password(new_password), user_id)
        )
        db.commit()
        return {"message": "Password updated successfully"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Could not update password: {str(e)}")
    finally:
        cursor.close(); db.close()

# ══════════════════════════════════════════════════════
#  USERS — DELETE ACCOUNT
# ══════════════════════════════════════════════════════
@app.delete("/users/{user_id}", status_code=status.HTTP_200_OK)
def delete_user(user_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT id FROM users WHERE id = %s", (user_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="User not found")
        cursor.execute("DELETE FROM users WHERE id = %s", (user_id,))
        db.commit()
        return {"message": "Account deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Delete failed: {str(e)}")
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  RECIPES — GET ALL
# ══════════════════════════════════════════════════════
@app.get("/recipes")
def get_recipes(category: str = None, diet: str = None):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        query, params, filters = "SELECT * FROM recipes", [], []
        if category: filters.append("category = %s"); params.append(category)
        if diet:     filters.append("(diet = %s OR diet = 'both')"); params.append(diet)
        if filters:  query += " WHERE " + " AND ".join(filters)
        query += " ORDER BY id DESC"
        cursor.execute(query, params)
        rows = cursor.fetchall()
        for r in rows:
            for col in ("ingredients", "instructions"):
                if isinstance(r.get(col), str):
                    try:    r[col] = json.loads(r[col])
                    except: r[col] = [l.strip() for l in r[col].splitlines() if l.strip()]
            if r.get("created_at"): r["created_at"] = str(r["created_at"])
        return rows
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  RECIPES — GET ONE
# ══════════════════════════════════════════════════════
@app.get("/recipes/{recipe_id}")
def get_recipe(recipe_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT * FROM recipes WHERE id = %s", (recipe_id,))
        r = cursor.fetchone()
        if not r: raise HTTPException(status_code=404, detail="Recipe not found")
        for col in ("ingredients", "instructions"):
            if isinstance(r.get(col), str):
                try:    r[col] = json.loads(r[col])
                except: r[col] = [l.strip() for l in r[col].splitlines() if l.strip()]
        if r.get("created_at"): r["created_at"] = str(r["created_at"])
        return r
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  RECIPES — CREATE
# ══════════════════════════════════════════════════════
@app.post("/recipes", status_code=status.HTTP_201_CREATED)
def create_recipe(recipe: dict):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute(
            """INSERT INTO recipes
               (name, description, category, diet, cook_time_minutes,
                calories_per_serving, servings, difficulty, image_url,
                ingredients, instructions)
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
            (
                recipe.get("name"), recipe.get("description"),
                recipe.get("category", "quick"), recipe.get("diet", "both"),
                recipe.get("cook_time_minutes"), recipe.get("calories_per_serving"),
                recipe.get("servings"), recipe.get("difficulty", "easy"),
                recipe.get("image_url"),
                json.dumps(recipe.get("ingredients", [])),
                json.dumps(recipe.get("instructions", [])),
            )
        )
        db.commit()
        return {"message": "Recipe created", "id": cursor.lastrowid}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Create failed: {str(e)}")
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  RECIPES — UPDATE
# ══════════════════════════════════════════════════════
@app.put("/recipes/{recipe_id}")
def update_recipe(recipe_id: int, recipe: dict):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT id FROM recipes WHERE id = %s", (recipe_id,))
        if not cursor.fetchone(): raise HTTPException(status_code=404, detail="Recipe not found")
        fields, values = [], []
        for key, val in recipe.items():
            if key in ("ingredients", "instructions") and isinstance(val, list):
                val = json.dumps(val)
            fields.append(f"{key} = %s"); values.append(val)
        if not fields: return {"message": "Nothing to update"}
        values.append(recipe_id)
        cursor.execute(f"UPDATE recipes SET {', '.join(fields)} WHERE id = %s", values)
        db.commit()
        return {"message": "Recipe updated"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Update failed: {str(e)}")
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  RECIPES — DELETE
# ══════════════════════════════════════════════════════
@app.delete("/recipes/{recipe_id}")
def delete_recipe(recipe_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT id FROM recipes WHERE id = %s", (recipe_id,))
        if not cursor.fetchone(): raise HTTPException(status_code=404, detail="Recipe not found")
        cursor.execute("DELETE FROM recipes WHERE id = %s", (recipe_id,))
        db.commit()
        return {"message": "Recipe deleted"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Delete failed: {str(e)}")
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  FITNESS — SAVE / UPSERT PROFILE
# ══════════════════════════════════════════════════════
@app.post("/fitness/profile", status_code=status.HTTP_201_CREATED)
def save_fitness_profile(data: FitnessProfile):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("""
            INSERT INTO fitness_profiles
                (user_id, sex, age, current_weight, height, desired_weight,
                 activity_factor, goal_type, bmr, tdee,
                 daily_calorie_target, estimated_weeks, bmi)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            ON DUPLICATE KEY UPDATE
                sex=%s, age=%s, current_weight=%s, height=%s,
                desired_weight=%s, activity_factor=%s, goal_type=%s,
                bmr=%s, tdee=%s, daily_calorie_target=%s,
                estimated_weeks=%s, bmi=%s,
                updated_at=CURRENT_TIMESTAMP
        """, (
            data.user_id, data.sex, data.age, data.current_weight, data.height,
            data.desired_weight, data.activity_factor, data.goal_type,
            data.bmr, data.tdee, data.daily_calorie_target, data.estimated_weeks, data.bmi,
            data.sex, data.age, data.current_weight, data.height,
            data.desired_weight, data.activity_factor, data.goal_type,
            data.bmr, data.tdee, data.daily_calorie_target, data.estimated_weeks, data.bmi,
        ))
        db.commit()
        return {"message": "Fitness profile saved"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Could not save profile: {str(e)}")
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  FITNESS — GET PROFILE
# ══════════════════════════════════════════════════════
@app.get("/fitness/profile/{user_id}")
def get_fitness_profile(user_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT * FROM fitness_profiles WHERE user_id = %s LIMIT 1", (user_id,))
        row = cursor.fetchone()
        if not row: raise HTTPException(status_code=404, detail="No fitness profile found")
        for col in ("current_weight", "height", "desired_weight", "activity_factor", "bmi"):
            if row.get(col) is not None: row[col] = float(row[col])
        for col in ("created_at", "updated_at"):
            if row.get(col): row[col] = str(row[col])
        return row
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  FITNESS — LOG WORKOUT
# ══════════════════════════════════════════════════════
@app.post("/fitness/workout-log", status_code=status.HTTP_201_CREATED)
def log_workout(data: WorkoutLog):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute(
            "INSERT INTO workout_logs (user_id, workout_date, workout_type, duration_minutes, notes) VALUES (%s,%s,%s,%s,%s)",
            (data.user_id, data.workout_date, data.workout_type, data.duration_minutes, data.notes)
        )
        db.commit()
        return {"message": "Workout logged", "id": cursor.lastrowid}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  FITNESS — GET WORKOUT HISTORY
# ══════════════════════════════════════════════════════
@app.get("/fitness/workout-log/{user_id}")
def get_workout_history(user_id: int, limit: int = 30):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute(
            "SELECT * FROM workout_logs WHERE user_id=%s ORDER BY workout_date DESC, id DESC LIMIT %s",
            (user_id, limit)
        )
        rows = cursor.fetchall()
        for r in rows:
            if r.get("workout_date"): r["workout_date"] = str(r["workout_date"])
            if r.get("created_at"):   r["created_at"]   = str(r["created_at"])
        return rows
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  FITNESS — LOG CALORIES
# ══════════════════════════════════════════════════════
@app.post("/fitness/calorie-log", status_code=status.HTTP_201_CREATED)
def log_calorie(data: CalorieLog):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute(
            "INSERT INTO calorie_logs (user_id, log_date, food_name, calories) VALUES (%s,%s,%s,%s)",
            (data.user_id, data.log_date, data.food_name, data.calories)
        )
        db.commit()
        return {"message": "Calorie logged", "id": cursor.lastrowid}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  FITNESS — GET CALORIE LOG
# ══════════════════════════════════════════════════════
@app.get("/fitness/calorie-log/{user_id}")
def get_calorie_log(user_id: int, date: str = None):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        if date:
            cursor.execute(
                "SELECT * FROM calorie_logs WHERE user_id=%s AND log_date=%s ORDER BY id DESC",
                (user_id, date)
            )
        else:
            cursor.execute(
                "SELECT * FROM calorie_logs WHERE user_id=%s ORDER BY log_date DESC, id DESC LIMIT 50",
                (user_id,)
            )
        rows = cursor.fetchall()
        for r in rows:
            if r.get("log_date"): r["log_date"] = str(r["log_date"])
        return rows
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  FITNESS — DELETE SINGLE CALORIE LOG ENTRY
# ══════════════════════════════════════════════════════
@app.delete("/fitness/calorie-log/{entry_id}")
def delete_calorie_log(entry_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT id FROM calorie_logs WHERE id = %s", (entry_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Entry not found")
        cursor.execute("DELETE FROM calorie_logs WHERE id = %s", (entry_id,))
        db.commit()
        return {"message": "Calorie entry deleted"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  BUDGET — SET / UPDATE MONTHLY BUDGET
# ══════════════════════════════════════════════════════
@app.post("/budget/set", status_code=status.HTTP_201_CREATED)
def set_budget(data: BudgetSet):
    if not data.user_id:
        raise HTTPException(status_code=400, detail="Must be logged in to save a budget")
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("""
            INSERT INTO user_budgets (user_id, monthly_budget)
            VALUES (%s, %s)
            ON DUPLICATE KEY UPDATE
                monthly_budget=VALUES(monthly_budget),
                updated_at=CURRENT_TIMESTAMP
        """, (data.user_id, data.monthly_budget))
        db.commit()
        return {"message": "Budget saved", "monthly_budget": data.monthly_budget}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Could not save budget: {str(e)}")
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  BUDGET — GET BUDGET
# ══════════════════════════════════════════════════════
@app.get("/budget/get/{user_id}")
def get_budget(user_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT * FROM user_budgets WHERE user_id = %s LIMIT 1", (user_id,))
        row = cursor.fetchone()
        if not row: return {"user_id": user_id, "monthly_budget": 0}
        for col in ("created_at", "updated_at"):
            if row.get(col): row[col] = str(row[col])
        return row
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  BUDGET — ADD EXPENSE
# ══════════════════════════════════════════════════════
@app.post("/budget/expense", status_code=status.HTTP_201_CREATED)
def add_expense(data: BudgetExpense):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute(
            "INSERT INTO budget_expenses (user_id, category, description, amount, expense_date) VALUES (%s,%s,%s,%s,%s)",
            (data.user_id, data.category, data.description, data.amount, data.expense_date)
        )
        db.commit()
        return {"message": "Expense added", "id": cursor.lastrowid}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Could not add expense: {str(e)}")
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  BUDGET — GET EXPENSES
# ══════════════════════════════════════════════════════
@app.get("/budget/expenses/{user_id}")
def get_expenses(user_id: int, limit: int = 100):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT id, user_id, category, description, amount, expense_date, created_at
            FROM budget_expenses WHERE user_id=%s
            ORDER BY expense_date DESC, id DESC LIMIT %s
        """, (user_id, limit))
        rows = cursor.fetchall()
        for r in rows:
            if r.get("expense_date"): r["expense_date"] = str(r["expense_date"])
            if r.get("created_at"):   r["created_at"]   = str(r["created_at"])
            if r.get("amount"):       r["amount"]        = float(r["amount"])
        return rows
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  BUDGET — DELETE SINGLE EXPENSE
# ══════════════════════════════════════════════════════
@app.delete("/budget/expense/{expense_id}")
def delete_expense(expense_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT id FROM budget_expenses WHERE id = %s", (expense_id,))
        if not cursor.fetchone(): raise HTTPException(status_code=404, detail="Expense not found")
        cursor.execute("DELETE FROM budget_expenses WHERE id = %s", (expense_id,))
        db.commit()
        return {"message": "Expense deleted"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  BUDGET — CLEAR ALL
# ══════════════════════════════════════════════════════
@app.delete("/budget/clear/{user_id}")
def clear_budget(user_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("DELETE FROM budget_expenses WHERE user_id = %s", (user_id,))
        cursor.execute("DELETE FROM user_budgets WHERE user_id = %s", (user_id,))
        db.commit()
        return {"message": "Budget and expenses cleared"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  SMART MEAL PLAN — SAVE (upsert, one per user)
# ══════════════════════════════════════════════════════
@app.post("/meal-plan/save", status_code=status.HTTP_201_CREATED)
def save_meal_plan(data: MealPlanSave):
    if not data.user_id:
        raise HTTPException(status_code=400, detail="Must be logged in to save a meal plan")
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("""
            INSERT INTO meal_plans
                (user_id, direction, target_calories, protein_g, carbs_g,
                 fats_g, tdee, bmi, weeks, weight_delta, meals_json)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            ON DUPLICATE KEY UPDATE
                direction=VALUES(direction),
                target_calories=VALUES(target_calories),
                protein_g=VALUES(protein_g),
                carbs_g=VALUES(carbs_g),
                fats_g=VALUES(fats_g),
                tdee=VALUES(tdee),
                bmi=VALUES(bmi),
                weeks=VALUES(weeks),
                weight_delta=VALUES(weight_delta),
                meals_json=VALUES(meals_json),
                updated_at=CURRENT_TIMESTAMP
        """, (
            data.user_id, data.direction, data.target_calories,
            data.protein_g, data.carbs_g, data.fats_g,
            data.tdee, data.bmi, data.weeks, data.weight_delta, data.meals_json,
        ))
        db.commit()
        return {"message": "Meal plan saved"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Could not save meal plan: {str(e)}")
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  SMART MEAL PLAN — GET
# ══════════════════════════════════════════════════════
@app.get("/meal-plan/{user_id}")
def get_meal_plan(user_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT * FROM meal_plans WHERE user_id = %s LIMIT 1", (user_id,))
        row = cursor.fetchone()
        if not row: raise HTTPException(status_code=404, detail="No meal plan saved yet")
        for col in ("created_at", "updated_at"):
            if row.get(col): row[col] = str(row[col])
        if row.get("bmi"): row["bmi"] = float(row["bmi"])
        return row
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  MY WEEKLY PLAN — SAVE (upsert, one per user)
# ══════════════════════════════════════════════════════
@app.post("/my-plan/save", status_code=status.HTTP_201_CREATED)
def save_my_plan(data: MyPlanSave):
    if not data.user_id:
        raise HTTPException(status_code=400, detail="Must be logged in to save your plan")
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("""
            INSERT INTO my_plans (user_id, plans_json)
            VALUES (%s, %s)
            ON DUPLICATE KEY UPDATE
                plans_json=VALUES(plans_json),
                updated_at=CURRENT_TIMESTAMP
        """, (data.user_id, data.plans_json))
        db.commit()
        return {"message": "My Plan saved"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Could not save plan: {str(e)}")
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  MY WEEKLY PLAN — GET
# ══════════════════════════════════════════════════════
@app.get("/my-plan/{user_id}")
def get_my_plan(user_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute(
            "SELECT plans_json, updated_at FROM my_plans WHERE user_id = %s LIMIT 1",
            (user_id,)
        )
        row = cursor.fetchone()
        if not row:
            return {"user_id": user_id, "plans": []}
        try:    plans = json.loads(row["plans_json"])
        except: plans = []
        return {
            "user_id":    user_id,
            "plans":      plans,
            "updated_at": str(row["updated_at"]) if row.get("updated_at") else None,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  MY WEEKLY PLAN — DELETE
# ══════════════════════════════════════════════════════
@app.delete("/my-plan/{user_id}")
def delete_my_plan(user_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("DELETE FROM my_plans WHERE user_id = %s", (user_id,))
        db.commit()
        return {"message": "My Plan cleared"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  FAVOURITES — ADD
# ══════════════════════════════════════════════════════
@app.post("/favourites/add", status_code=status.HTTP_201_CREATED)
def add_favourite(data: dict):
    user_id   = data.get("user_id")
    recipe_id = data.get("recipe_id")
    if not user_id:   raise HTTPException(status_code=401, detail="Login required to save favourites")
    if not recipe_id: raise HTTPException(status_code=400, detail="recipe_id is required")
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("SELECT id FROM recipes WHERE id = %s", (recipe_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Recipe not found")
        cursor.execute(
            "INSERT IGNORE INTO favourite_recipes (user_id, recipe_id) VALUES (%s, %s)",
            (user_id, recipe_id)
        )
        db.commit()
        return {"message": "Recipe added to favourites"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  FAVOURITES — REMOVE
#  NOTE: Must be defined BEFORE /favourites/{user_id}
#  so FastAPI doesn't try to parse "remove" as an int.
# ══════════════════════════════════════════════════════
@app.delete("/favourites/remove")
async def remove_favourite(request: Request):
    data      = await request.json()
    user_id   = data.get("user_id")
    recipe_id = data.get("recipe_id")
    if not user_id:   raise HTTPException(status_code=401, detail="Login required")
    if not recipe_id: raise HTTPException(status_code=400, detail="recipe_id is required")
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute(
            "DELETE FROM favourite_recipes WHERE user_id = %s AND recipe_id = %s",
            (user_id, recipe_id)
        )
        db.commit()
        return {"message": "Removed from favourites"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  FAVOURITES — CHECK ONE
#  NOTE: Must be defined BEFORE /favourites/{user_id}
#  so FastAPI doesn't swallow "check" as the user_id.
# ══════════════════════════════════════════════════════
@app.get("/favourites/check/{user_id}/{recipe_id}")
def check_favourite(user_id: int, recipe_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute(
            "SELECT id FROM favourite_recipes WHERE user_id = %s AND recipe_id = %s",
            (user_id, recipe_id)
        )
        return {"is_favourite": cursor.fetchone() is not None}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()


# ══════════════════════════════════════════════════════
#  FAVOURITES — GET ALL FOR USER
#  NOTE: Generic {user_id} route MUST come last.
# ══════════════════════════════════════════════════════
@app.get("/favourites/{user_id}")
def get_favourites(user_id: int):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT r.* FROM recipes r
            INNER JOIN favourite_recipes f ON r.id = f.recipe_id
            WHERE f.user_id = %s ORDER BY f.created_at DESC
        """, (user_id,))
        rows = cursor.fetchall()
        for r in rows:
            for col in ("ingredients", "instructions"):
                if isinstance(r.get(col), str):
                    try:    r[col] = json.loads(r[col])
                    except: r[col] = [l.strip() for l in r[col].splitlines() if l.strip()]
            if r.get("created_at"): r["created_at"] = str(r["created_at"])
        return rows
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cursor.close(); db.close()