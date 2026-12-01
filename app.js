const { createSongs, getSongs, addSong, updateSong, addSongComment, deleteSong, addComminglePost, getComminglePosts, updateComminglePost, deleteComminglePost } = require("./server");
const path = require("path");
const express = require("express");
const cors = require("cors");
const app = express();
const Joi = require("joi");
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const submissionSchema = Joi.object({
    username: Joi.string()
        .trim()
        .pattern(/^@?[a-zA-Z0-9_]{1,30}$/)
        .allow("")
        .default("")
        .messages({
            "string.pattern.base":
                "Username can contain 1–30 letters, numbers, or underscores, with an optional @ at the start."
        }),

    title: Joi.string().trim().max(200).required(),
    artist: Joi.string().trim().max(200).allow("").default(""),

    spotify_url: Joi.string()
        .trim()
        .max(2048)
        .uri({ scheme: ["https"] })
        .pattern(
            /^https:\/\/open\.spotify\.com\/(?:intl-[a-zA-Z-]+\/)?track\/[a-zA-Z0-9]{22}\/?(?:\?[^#\s]*)?$/
        )
        .required()
        .messages({
            "string.pattern.base":
                "Please enter a standard Spotify song link."
        }),

    description: Joi.string().trim().max(3000).required(),

    genres: Joi.array()
        .items(
            Joi.string().valid(
                "Lo-fi",
                "Indie Rock",
                "Jazz",
                "Electronic",
                "Hip Hop",
                "Classical",
                "Ambient",
                "Post-Punk",
                "Shoegaze",
                "Hyperpop",
                "UK Garage",
                "IDM",
                "Acid House",
                "Slowcore",
                "Dreampop"
            )
        )
        .unique()
        .max(5)
        .default([]),

    descriptors: Joi.array()
        .items(Joi.string().trim().max(50).required())
        .max(20)
        .default([])
}).required();

const idSchema = Joi.object({
    id: Joi.string()
        .pattern(/^[a-fA-F0-9]{24}$/)
        .required()
});

const songEditSchema = Joi.object({
    title: submissionSchema.extract("title"),
    artist: submissionSchema.extract("artist"),

    description: Joi.string().trim().max(3000).allow("").required(),

    spotify_url: submissionSchema
        .extract("spotify_url")
        .allow("")
}).required();

const songCommentSchema = Joi.object({
    username: submissionSchema.extract("username"),
    text: Joi.string().trim().max(1500).required()
}).required();

const commingleSchema = Joi.object({
    username: submissionSchema.extract("username"),

    text: Joi.string()
        .trim()
        .max(1500)
        .required(),

    spotify_url: submissionSchema
        .extract("spotify_url")
        .max(2000)
        .optional()
        .allow("")
        .default("")
}).required();

function validateBody(schema) {
    return function (req, res, next) {
        const { error, value } = schema.validate(req.body, {
            abortEarly: false
        });

        if (error) {
            return res.status(400).json({
                message: error.details.map((item) => item.message).join(" ")
            });
        }

        req.validatedBody = value;
        next();
    };
}

function requireAdmin(action) {
    return function (req, res, next) {
        const token = process.env.ADMIN_DELETE_TOKEN;

        if (!token) {
            return res.status(503).json({
                message: action === "edit"
                    ? "Admin editing is not configured."
                    : "Deleting posts is not configured."
            });
        }

        if (req.get("Authorization") !== `Bearer ${token}`) {
            return res.status(403).json({
                message: `You do not have permission to ${action} posts.`
            });
        }

        next();
    };
}

function validateId(req, res, next) {
    const { error } = idSchema.validate(req.params);

    if (error) {
        return res.status(400).json({
            message: req.path.startsWith("/api/songs/")
                ? "Invalid song ID."
                : "Invalid post ID."
        });
    }

    next();
}

createSongs().catch(console.error);

app.get("/api/songs", async function (req, res) {
    try {
        const songs = await getSongs();
        res.json(songs);
    } catch (error) {
        console.error("Could not load songs:", error);

        res.status(500).json({
            message: "Could not load songs."
        });
    }
});

app.post("/api/songs", validateBody(submissionSchema), async function (req, res) {
    try {
        const song = await addSong(req.validatedBody);
        return res.status(201).json(song);
    } catch (error) {
        console.error("Could not save song:", error);
        return res.status(500).json({
            message: "Could not save your song."
        });
    }
});

app.delete("/api/songs/:id", requireAdmin("delete"), validateId, async function (req, res) {
    try {
        const deletedSong = await deleteSong(req.params.id);

        if (!deletedSong) {
            return res.status(404).json({
                message: "Post not found."
            });
        }

        return res.status(200).json({
            message: "Post deleted successfully.",
            id: String(deletedSong._id)
        });
    } catch (error) {
        console.error("Could not delete song:", error);

        return res.status(500).json({
            message: "Could not delete the post."
        });
    }
});

app.get("/api/commingle/posts", async function (req, res) {
    try {
        const posts = await getComminglePosts("commingle");

        return res.status(200).json(posts);
    } catch (error) {
        console.error("Could not load Commingle posts:", error);

        return res.status(500).json({
            message: "Could not load posts."
        });
    }
});

app.post("/api/commingle/posts", validateBody(commingleSchema), async function (req, res) {
    try {
        const result = await addComminglePost(req.validatedBody);

        return res.status(201).json(result);
    } catch (error) {
        console.error("Could not create Commingle post:", error);

        return res.status(500).json({
            message: "Could not create post."
        });
    }
});

function checkCommingleEditRequest(req, res, next) {
    const token = req.get("X-Edit-Token");

    if (!token || !/^[a-f0-9]{64}$/.test(token)) {
        return res.status(403).json({
            message: "A valid post edit token is required."
        });
    }

    next();
}

app.put("/api/commingle/posts/:id",
    validateId,
    checkCommingleEditRequest,
    validateBody(commingleSchema),
    async function (req, res) {
        try {
            const post = await updateComminglePost(
                req.params.id,
                req.validatedBody,
                req.get("X-Edit-Token")
            );

            if (!post) {
                return res.status(404).json({
                    message: "Post not found or edit token does not match."
                });
            }

            return res.status(200).json(post);
        } catch (error) {
            console.error("Could not update Commingle post:", error);

            return res.status(500).json({
                message: "Could not update post."
            });
        }
    }
);

app.delete(
    "/api/commingle/posts/:id",
    validateId,
    checkCommingleEditRequest,
    async function (req, res) {
        try {
            const post = await deleteComminglePost(
                req.params.id,
                req.get("X-Edit-Token")
            );

            if (!post) {
                return res.status(404).json({
                    message: "Post not found or edit token does not match."
                });
            }

            return res.status(200).json({
                message: "Post has been deleted.",
                id: String(post._id)
            });
        } catch (error) {
            console.error("Could not delete Commingle post:", error);

            return res.status(500).json({
                message: "Could not delete post."
            });
        }
    }
);

app.put("/api/songs/:id", requireAdmin("edit"), validateId,
    validateBody(songEditSchema), async function (req, res) {
        try {
            const song = await updateSong(req.params.id, req.validatedBody);

            if (!song) {
                return res.status(404).json({
                    message: "Post not found."
                });
            }

            return res.status(200).json(song);
        } catch (error) {
            console.error("Could not update song:", error);

            return res.status(500).json({
                message: "Could not update post."
            });
        }
    }
);

app.post("/api/songs/:id/comments", validateId, validateBody(songCommentSchema), async function (req, res) {
    try {
        const comment = await addSongComment(req.params.id, req.validatedBody);

        if (!comment) {
            return res.status(404).json({
                message: "Post not found."
            });
        }

        return res.status(201).json(comment);
    } catch (error) {
        console.error("Could not add comment:", error);

        return res.status(500).json({
            message: "Could not add comment."
        });
    }
});

app.use(express.static(path.join(__dirname, "public")));

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});