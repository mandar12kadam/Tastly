from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# bcrypt only processes the first 72 bytes
MAX_BCRYPT_LENGTH = 72


def hash_password(password: str) -> str:
    """Hash a plain-text password using bcrypt."""
    safe_password = password[:MAX_BCRYPT_LENGTH]
    return pwd_context.hash(safe_password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Check a plain-text password against its bcrypt hash."""
    try:
        safe_password = plain_password[:MAX_BCRYPT_LENGTH]
        return pwd_context.verify(safe_password, hashed_password)
    except Exception:
        return False