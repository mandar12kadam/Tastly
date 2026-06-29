from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List


class UserSignup(BaseModel):
    fullName: str
    email:    EmailStr
    password: str = Field(min_length=6, max_length=72)
    diet:     str


class UserLogin(BaseModel):
    email:    EmailStr
    password: str


class RecipeCreate(BaseModel):
    name:                 str
    description:          Optional[str]       = None
    category:             str
    diet:                 str
    cook_time_minutes:    Optional[int]       = None
    calories_per_serving: Optional[int]       = None
    servings:             Optional[int]       = None
    difficulty:           Optional[str]       = "easy"
    image_url:            Optional[str]       = None
    ingredients:          List[str]           = []
    instructions:         List[str]           = []


class RecipeUpdate(BaseModel):
    name:                 Optional[str]       = None
    description:          Optional[str]       = None
    category:             Optional[str]       = None
    diet:                 Optional[str]       = None
    cook_time_minutes:    Optional[int]       = None
    calories_per_serving: Optional[int]       = None
    servings:             Optional[int]       = None
    difficulty:           Optional[str]       = None
    image_url:            Optional[str]       = None
    ingredients:          Optional[List[str]] = None
    instructions:         Optional[List[str]] = None


class RecipeResponse(BaseModel):
    id:                   int
    name:                 str
    description:          Optional[str]
    category:             str
    diet:                 str
    cook_time_minutes:    Optional[int]
    calories_per_serving: Optional[int]
    servings:             Optional[int]
    difficulty:           Optional[str]
    image_url:            Optional[str]
    ingredients:          List[str]
    instructions:         List[str]
    created_at:           Optional[str]


class FitnessProfile(BaseModel):
    user_id:              Optional[int]   = None
    sex:                  str
    age:                  int
    current_weight:       float
    height:               float
    desired_weight:       float
    activity_factor:      float
    goal_type:            str
    bmr:                  int
    tdee:                 int
    daily_calorie_target: int
    estimated_weeks:      int
    bmi:                  float


class WorkoutLog(BaseModel):
    user_id:          Optional[int] = None
    workout_date:     str
    workout_type:     str
    duration_minutes: Optional[int] = None
    notes:            Optional[str] = None


class CalorieLog(BaseModel):
    user_id:   Optional[int] = None
    log_date:  str
    food_name: str
    calories:  int


class BudgetSet(BaseModel):
    user_id:        int
    monthly_budget: float = Field(gt=0)


class BudgetExpense(BaseModel):
    user_id:      Optional[int] = None
    category:     str
    description:  str
    amount:       float = Field(gt=0)
    expense_date: str


class MealPlanSave(BaseModel):
    user_id:         int
    direction:       str        # lose | gain | maintain
    target_calories: int
    protein_g:       int
    carbs_g:         int
    fats_g:          int
    tdee:            int
    bmi:             float
    weeks:           int
    weight_delta:    float = 0  # absolute kg difference (|desired - current|)
    meals_json:      str


class MyPlanSave(BaseModel):
    user_id:    int
    plans_json: str