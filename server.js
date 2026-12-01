const mongoose = require("mongoose");
const crypto = require("crypto");
require("dotenv").config();

mongoose
    .connect(process.env.MONGODB_URL)
    .then(() => console.log("Connected to MongoDB..."))
    .catch(err => console.error("Could not connect to MongoDB...", err));

const schema = new mongoose.Schema({
    song_name: String,
    song_artist: String,
    song_genre: String,
    song_picture: String,
    song_of_the_day: Boolean,
    song_description: String,
    spotify_url: String,
    descriptors: [String],
    post: {
        username: String,
        user_picture: String,
        time: String,
        text: String,
        likes: Number,
        comment_count: Number,
        reposts: Number
    },
    comments: [
        {
            username: String,
            user_picture: String,
            time: String,
            text: String
        }
    ]
});

const Song = mongoose.model("Song", schema);
const comminglePostSchema = new mongoose.Schema(
    {
        room_id: {
            type: String,
            default: "commingle",
            required: true
        },
        username: {
            type: String,
            default: "@anonymous",
            maxlength: 31
        },
        text: {
            type: String,
            trim: true,
            required: true,
            maxlength: 1500
        },
        spotify_url: {
            type: String,
            trim: true,
            default: "",
            maxlength: 2000
        },
        edit_token_hash: {
            type: String,
            required: true,
            select: false
        }
    },
    {
        timestamps: true
    }
);

const ComminglePost = mongoose.model(
    "ComminglePost", comminglePostSchema
);

const songs = [
    {
        song_name: "Silver Soul",
        song_artist: "Echo Lake",
        song_genre: "Shoegaze / Dreampop",
        song_picture: "images/silver-soul.svg",
        song_of_the_day: false,
        song_description: "",
        post: {
            username: "@Sander_D",
            user_picture: "images/sander-d.svg",
            time: "2h ago",
            text: "",
            likes: 0,
            comment_count: 0,
            reposts: 0
        },
        comments: []
    },
    {
        song_name: "Broken Code",
        song_artist: "Hex Unit",
        song_genre: "IDM / Breakcore",
        song_picture: "images/broken-code.svg",
        song_of_the_day: false,
        song_description: "",
        post: {
            username: "@null_pointer",
            user_picture: "images/null-pointer.svg",
            time: "4h ago",
            text: "",
            likes: 0,
            comment_count: 0,
            reposts: 0
        },
        comments: []
    },
    {
        song_name: "Overload",
        song_artist: "Sega Blue",
        song_genre: "Hyperpop / Bubblegum",
        song_picture: "images/overload.svg",
        song_of_the_day: false,
        song_description: "",
        post: {
            username: "@hyper_active",
            user_picture: "images/hyper-active.svg",
            time: "6h ago",
            text: "",
            likes: 0,
            comment_count: 0,
            reposts: 0
        },
        comments: []
    },
    {
        song_name: "Midnight In Neon",
        song_artist: "Aurora Veil",
        song_genre: "Dream Pop",
        song_picture: "images/sotd.svg",
        song_of_the_day: true,
        song_description: "A hauntingly beautiful track that blends dreamy synth textures with ethereal vocals. Midnight in Neon captures that rare feeling of wandering through a city that is somehow both electric and serene.",
        post: {
            username: "@stellarwaves",
            user_picture: "",
            time: "",
            text: "",
            likes: 0,
            comment_count: 0,
            reposts: 0
        },
        comments: []
    },
    {
        song_name: "Neon Drift",
        song_artist: "Vapor Space",
        song_genre: "Ambient Techno",
        song_picture: "images/neon-drift.svg",
        song_of_the_day: false,
        song_description: "",
        post: {
            username: "@Nite_Glow",
            user_picture: "images/nite-glow.svg",
            time: "",
            text: "This new ambient techno piece from Tokyo's underground is stellar. Pure architectural synthesizer lines. Ideal for late-night code runs.",
            likes: 42,
            comment_count: 9,
            reposts: 14
        },
        comments: []
    },
    {
        song_name: "Weight of Water",
        song_artist: "Slow Drift",
        song_genre: "Slowcore / Sadcore",
        song_picture: "images/weight-of-water.svg",
        song_of_the_day: false,
        song_description: "",
        post: {
            username: "@Fuzz_Lord",
            user_picture: "images/fuzz-lord.svg",
            time: "",
            text: "The guitar tones on this slowcore track are heavier than a lead blanket. Fans of Codeine and Duster, look no further.",
            likes: 89,
            comment_count: 18,
            reposts: 31
        },
        comments: []
    },
    {
        song_name: "Dream Theory",
        song_artist: "Prism",
        song_genre: "Ethereal Ambient",
        song_picture: "images/dream-theory.svg",
        song_of_the_day: false,
        song_description: "",
        post: {
            username: "",
            user_picture: "",
            time: "",
            text: "Deeply cinematic. The way the pads dissolve is perfect.",
            likes: 0,
            comment_count: 0,
            reposts: 0
        },
        comments: []
    },
    {
        song_name: "Static Wind",
        song_artist: "The Dead Air",
        song_genre: "Post-Punk",
        song_picture: "images/static-wind.svg",
        song_of_the_day: false,
        song_description: "",
        post: {
            username: "",
            user_picture: "",
            time: "",
            text: "Incredible bassline, feels straight out of Manchester 1981.",
            likes: 0,
            comment_count: 0,
            reposts: 0
        },
        comments: []
    }
];

async function createSongs() {
    const count = await Song.countDocuments();
    if (count === 0) {
        const result = await Song.insertMany(songs);
        console.log(`${result.length} songs inserted.`);
    } else {
        console.log("Songs already exist in the database. Skipping seed.");
    }
}

async function getSongs() {
    return await Song.find();
}

async function addSong(data) {
    const song = new Song({
        song_name: data.title,
        song_artist: data.artist,
        song_genre: data.genres.join(" / "),
        song_picture: "",
        song_of_the_day: false,
        song_description: data.description,
        spotify_url: data.spotify_url,
        descriptors: data.descriptors,
        post: {
            username: data.username
                ? `@${data.username.replace(/^@/, "")}`
                : "@anonymous",
            user_picture: "",
            time: new Date().toISOString(),
            text: data.description,
            likes: 0,
            comment_count: 0,
            reposts: 0
        },
        comments: []
    });

    return await song.save();
}

async function updateSong(id, data) {
    return await Song.findByIdAndUpdate(
        id,
        {
            $set: {
                song_name: data.title,
                song_artist: data.artist,
                song_description: data.description,
                spotify_url: data.spotify_url,
                "post.text": data.description
            }
        },
        {
            returnDocument: "after",
            runValidators: true
        }
    );
}

async function addSongComment(id, data) {
    const commentId = new mongoose.Types.ObjectId();

    const song = await Song.findByIdAndUpdate(
        id,
        {
            $push: {
                comments: {
                    _id: commentId,
                    username: formatUsername(data.username),
                    user_picture: "",
                    time: new Date().toISOString(),
                    text: data.text
                }
            },
            $inc: {
                "post.comment_count": 1
            }
        },
        {
            returnDocument: "after",
            runValidators: true
        }
    );

    if (!song) {
        return null;
    }

    return song.comments.id(commentId);
}

function formatUsername(username) {
    const name = (username || "").trim().replace(/^@/, "");
    return name ? `@${name}` : "@anonymous";
}

function hashEditToken(token) {
    return crypto.createHash("sha256").update(token).digest("hex");
}

async function addComminglePost(data) {
    const editToken = crypto.randomBytes(32).toString("hex");

    const post = await ComminglePost.create({
        room_id: data.room_id || "commingle",
        username: formatUsername(data.username),
        text: data.text,
        spotify_url: data.spotify_url || "",
        edit_token_hash: hashEditToken(editToken)
    });

    const publicPost = post.toObject();

    delete publicPost.edit_token_hash;

    return {
        post: publicPost,
        editToken
    };
}

async function getComminglePosts(roomId = "commingle") {
    return await ComminglePost.find({
        room_id: roomId
    })
        .sort({ createdAt: -1, _id: -1 })
        .limit(100);
}

async function updateComminglePost(id, data, editToken) {
    if (
        !mongoose.isObjectIdOrHexString(id) ||
        typeof editToken !== "string" ||
        !/^[a-f0-9]{64}$/.test(editToken)
    ) {
        return null;
    }

    return await ComminglePost.findOneAndUpdate(
        {
            _id: id,
            edit_token_hash: hashEditToken(editToken)
        },
        {
            $set: {
                username: formatUsername(data.username),
                text: data.text,
                spotify_url: data.spotify_url || ""
            }
        },
        {
            returnDocument: "after",
            runValidators: true
        }
    );
}

async function deleteSong(id) {
    if (!mongoose.isObjectIdOrHexString(id)) {
        return null;
    }

    return await Song.findByIdAndDelete(id);
}

async function deleteComminglePost(id, editToken) {
    if (
        !mongoose.isObjectIdOrHexString(id) ||
        typeof editToken !== "string" ||
        !/^[a-f0-9]{64}$/.test(editToken)
    ) {
        return null;
    }

    return await ComminglePost.findOneAndDelete({
        _id: id,
        edit_token_hash: hashEditToken(editToken)
    });
}

module.exports = { createSongs, getSongs, addSong, updateSong, addSongComment, deleteSong, addComminglePost, getComminglePosts, updateComminglePost, deleteComminglePost };