import mysql.connector
from mysql.connector import Error


def get_db():
    """
    Returns a raw mysql.connector connection.
    Always call cursor.close() and db.close() in a finally block after use.
    """
    try:
        connection = mysql.connector.connect(
            host="localhost",
            user="root",
            password="",   # ← change to your MySQL password
            database="tastly_db"
        )
        return connection
    except Error as e:
        print("MySQL connection error:", e)
        raise e