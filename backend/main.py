from typing import Optional

from fastapi import FastAPI, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from mockData import product

app = FastAPI(title="FastAPI Posts & Products API")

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


my_posts = [
    {
        "id": 1,
        "title": "First Post 1",
        "content": "This is the content of the first post 1",
        "published": True,
        "rating": 5,
    },
    {
        "id": 2,
        "title": "Second Post 2",
        "content": "This is the content of the second post 2",
        "published": True,
        "rating": 4,
    },
]
next_id = 3


def find_post(post_id: int):
    for p in my_posts:
        if p["id"] == post_id:
            return p
    return None


def find_index_post(post_id: int):
    for i, p in enumerate(my_posts):
        if p["id"] == post_id:
            return i
    return None


@app.get("/")
def root():
    return {"message": "Welcome to my api"}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/posts")
def get_posts():
    return {"data": my_posts}


@app.get("/posts/{post_id}")
def get_post(post_id: int):
    post = find_post(post_id)
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"post with id: {post_id} was not found",
        )
    return {"post_detail": post}


@app.post("/posts", status_code=status.HTTP_201_CREATED)
def create_post(new_post: Post):
    global next_id
    post_dict = new_post.model_dump()
    post_dict["id"] = next_id
    next_id += 1
    my_posts.append(post_dict)
    return {"New_post": post_dict}


@app.put("/posts/{post_id}")
def update_post(post_id: int, post: UpdatePost):
    index = find_index_post(post_id)
    if index is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"post with id: {post_id} was not found",
        )
    updated_post = post.model_dump()
    updated_post["id"] = post_id
    my_posts[index] = updated_post
    return {"updated_post": updated_post}


@app.delete("/posts/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_post(post_id: int):
    index = find_index_post(post_id)
    if index is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"post with id: {post_id} was not found",
        )
    my_posts.pop(index)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.get("/products")
def get_products():
    return {"data": product}


@app.get("/products/{product_id}")
def get_one_product(product_id: int):
    for item in product:
        if item["id"] == product_id:
            return item
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"product with id: {product_id} was not found",
    )
