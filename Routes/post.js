const express = require("express");
const router = express.Router();
const Post = require("../Models/post");
const authMiddleware = require("../Middleware/authMiddleware");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

//Multer 
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/"); // folder where images will be stored
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });


// CREATE A NEW POST (Protected)

router.post("/", authMiddleware, upload.single("image"), async (req, res) => {
  try {
    const { title, subtitle, content, } = req.body;
    let imageUrl=null;

    // REQUIRED: validate title and content and subtitle
    if (!title || !content ||!subtitle) {
      return res.status(400).json({ message: "Title,Subtitle and content are required" });
    }
      
     if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`; // store the path
    }
    
    const post = new Post({
      user: req.user.id, // comes from JWT
      title,
      subtitle,
      content,
      imageUrl, // optional
    });

    await post.save();

    res.status(201).json(post);
  } catch (err) {
    console.error("Post creation error:", err);
    res.status(500).json({ message: "Server error" });
  }
});


// GET ALL POSTS (Protected)

router.get("/", authMiddleware, async (req, res) => {
  try {
   
    const posts = await Post.find().populate("user", "name email").sort({ createdAt: -1 });
    res.status(200).json(posts);
  } catch (err) {
    console.error("Get posts error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET a single post by ID (Protected)
router.get("/single/:id", authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate("user", "name email");
    if (!post) return res.status(404).json({ message: "Post not found" });
    res.status(200).json(post);
  } catch (err) {
    console.error("Get post by ID error:", err);
    res.status(500).json({ message: "Server error" });
  }
});


// GET POSTS BY LOGGED-IN USER (Protected)

router.get("/my-posts", authMiddleware, async (req, res) => {
  try {
    
    const myPosts = await Post.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json(myPosts);
  } catch (err) {
    console.error("Get my posts error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE A POST (Protected)
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    // Ensure the user owns the post
    if (post.user.toString() !== req.user.id) {
      return res.status(403).json({ message: "You are not authorized to delete this post" });
    }

    // Delete the image file if it exists
    if (post.imageUrl) {
  const imagePath = post.imageUrl.replace("/uploads/", "uploads/");
  fs.unlink(imagePath, (err) => {
    if (err && err.code !== 'ENOENT') console.log("Failed to delete image:", err);
  });
}

    await post.deleteOne();
    res.json({ message: "Post deleted successfully" });
  } catch (err) {
    console.error("Delete post error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// EDIT / UPDATE A POST (Protected)
router.put("/:id", authMiddleware, upload.single("image"), async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    // Ensure the user owns the post
    if (post.user.toString() !== req.user.id) {
      return res.status(403).json({ message: "You are not authorized to edit this post" });
    }

    // Update fields
    post.title = req.body.title || post.title;
    post.subtitle = req.body.subtitle || post.subtitle;
    post.content = req.body.content || post.content;

    // If a new image is uploaded, delete the old one
    if (req.file) {
      if (post.imageUrl) {
  const oldImagePath = post.imageUrl.replace("/uploads/", "uploads/");
  fs.unlink(oldImagePath, (err) => {
    if (err && err.code !== 'ENOENT') console.log("Failed to delete old image:", err);
  });
}
      post.imageUrl = `/uploads/${req.file.filename}`;
    }

    await post.save();
    res.json({ message: "Post updated successfully", post });
  } catch (err) {
    console.error("Update post error:", err);
    res.status(500).json({ message: "Server error" });
  }
});



module.exports = router;
