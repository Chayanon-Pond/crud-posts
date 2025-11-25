import 'dotenv/config';
import express from 'express';
import { Database } from './util/db.mjs';
import { validateCreatePostData } from './middlewares/post.validation.mjs';

const app = express();
const PORT = 4000;
const db = new Database();

app.use(express.json());
const client = await db.pool.connect();

app.get("/test",(req,res)=>{
    return res.status(200).json(
        console.log("sever is running")
    );
});
app.post("/post", validateCreatePostData, async(req,res)=>{
    // Validate required fields first
    if(!req.body.title || !req.body.content || !req.body.length){
        return res.status(400).json({
            message: "Missing required fields: title, content, length",
        });
    }
    
    try{
        const newPost = {
            ...req.body,
            created_at: new Date(),
            updated_at: new Date(),
            published_at: new Date(),
        }
        const result = await client.query(
            `INSERT INTO posts (user_id, title, content, category, length, created_at, updated_at, published_at, status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
            [
                1, // Assuming user_id is 1 for this example
                newPost.title,
                newPost.content,
                newPost.category || 'general',
                newPost.length,
                newPost.created_at,
                newPost.updated_at,
                newPost.published_at,
                newPost.status || 'draft',
            ]
        )   
        return res.status(201).json({
            message: "Post created successfully",
            post: result.rows[0],
        });

    }catch(error){
        console.error("Error creating post:", error);
        return res.status(500).json({
            message: "Internal server error",
        });

    }
    
    finally{
        client.release();
    }
})

app.get("/posts", async (req,res) => {
    let result;
    const category = req.query.category;
    const length = req.query.length;
    try{
         result = await client.query('SELECT * FROM posts where (category = $1 or $1 is null or $1 = "") and (length = $2 or $2 is null or $2 = "")', [category, length]);

    }catch(error){
        console.error("Error fetching posts:", error);
        return res.status(500).json({
            message: "Internal server error",
        });
    }
    finally{
        client.release();
    }
    return res.status(200).json({
        data: result.rows,
    });
})

app.get("/posts/:postId", async (req,res) => {
    const  postId  = req.params.postId;
    if(postId == null || !postId){
        return res.status(400).json({
            message: "Missing required parameter: postId",
        });
    }
    try{
        const result = await client.query('SELECT * FROM posts WHERE id = $1', [postId]);
        return res.status(200).json({
            data: result.rows[0],
        });

    }catch(error){
        console.error("Error fetching post:", error);
        return res.status(500).json({
            message: "Internal server error",
        });
    }
    finally{
        client.release();
    }


});

app.put("/posts/:postId", async (req,res) => {
    const newupdateId = req.params.postId;
    const newUpdate = {...req.body, update_at : new Date()};
    try{
        const result =await client.query(
            `UPDATE posts SET title = $2, content = $3, category = $4, length = $5, status = $6, updated_at = $7 WHERE post_id = $1 *`,
            [
                newUpdate.title,
                newUpdate.content,
                newUpdate.category,
                newUpdate.length,
                newUpdate.updated_at,
                newUpdate.status,
                newupdateId
            ]
        );
        return res.status(200).json({
            message: "Post updated successfully",
            post: result.rows[0],
        });
    }catch(error){
        console.log("Error updating post:", error);
        return res.status(500).json({
            message: "Internal server error",error
        });
    }
    finally{
        client.release();
    }
})




app.listen(PORT,()=>{
    console.log(`Server is running on http://localhost:${PORT}`);
});