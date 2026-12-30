"""PostgreSQL-backed FastAPI CRUD example.

Requires PostgreSQL and psycopg[binary] (see requirements.txt and .env.example).
Use `main.py` for the in-memory API that runs without a database.
"""

import os
import time
from typing import Optional

import psycopg
from fastapi import FastAPI, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware
from psycopg.rows import dict_row
from pydantic import BaseModel

app = FastAPI(title="FastAPI Posts API (PostgreSQL)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class Post(BaseModel):
    title: str
    content: str
    published: bool = True
    rating: Optional[int] = None


class UpdatePost(BaseModel):
    title: str
    content: str
    published: bool = True
    rating: Optional[int] = None


def connect_db(max_attempts: int = 5, delay_seconds: int = 2):
    host = os.getenv("DB_HOST", "localhost")
    dbname = os.getenv("DB_NAME", "fastapi")
    user = os.getenv("DB_USER", "postgres")
    password = os.getenv("DB_PASSWORD", "")
    port = int(os.getenv("DB_PORT", "5432"))

    for attempt in range(1, max_attempts + 1):
        try:
            conn = psycopg.connect(
                host=host,
                dbname=dbname,
                user=user,
                password=password,
                port=port,
                row_factory=dict_row,
            )
            print("Database connection was successful!")
            return conn
        except Exception as error:
            print(f"Database connection attempt {attempt}/{max_attempts} failed: {error}")
            if attempt == max_attempts:
                raise RuntimeError(f"Database connection failed: {error}") from error
            time.sleep(delay_seconds)


conn = connect_db()


@app.get("/")
def root():
    return {"message": "Welcome to my api"}


@app.get("/posts")
def get_posts():
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM posts ORDER BY id")
        posts = cur.fetchall()
    return {"data": posts}


@app.post("/posts", status_code=status.HTTP_201_CREATED)
def create_post(post: Post):
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO posts (title, content, published)
            VALUES (%s, %s, %s)
            RETURNING *
            """,
            (post.title, post.content, post.published),
        )
        new_post = cur.fetchone()
        conn.commit()
    return {"New_post": new_post}


@app.get("/posts/{post_id}")
def get_post(post_id: int):
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM posts WHERE id = %s", (post_id,))
        post = cur.fetchone()
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"post with id: {post_id} was not found",
        )
    return {"post_detail": post}


@app.delete("/posts/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_post(post_id: int):
    with conn.cursor() as cur:
        cur.execute("DELETE FROM posts WHERE id = %s RETURNING id", (post_id,))
        deleted_post = cur.fetchone()
        conn.commit()
    if not deleted_post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"post with id: {post_id} was not found",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.put("/posts/{post_id}")
def update_post(post_id: int, post: UpdatePost):
    with conn.cursor() as cur:
        cur.execute(
            """
            UPDATE posts
            SET title = %s, content = %s, published = %s
            WHERE id = %s
            RETURNING *
            """,
            (post.title, post.content, post.published, post_id),
        )
        updated_post = cur.fetchone()
        conn.commit()
    if not updated_post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"post with id: {post_id} was not found",
        )
    return {"updated_post": updated_post}
