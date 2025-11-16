const mongoose = require("mongoose");


const postSchema = new mongoose.Schema({
 
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true 
  },

  title: { 
    type: String, 
    required: true 
  },

  subtitle: { 
    type: String 
  },

  content: { 
    type: String, 
    required: true 
  },

  // Optional image URL for the post
  imageUrl: { 
    type: String // can store a URL or file path
  },
}, { 
  timestamps: true 
});


module.exports = mongoose.model("Post", postSchema);
