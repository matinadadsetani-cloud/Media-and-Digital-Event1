const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { Pool } = require("pg");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// اتصال به دیتابیس Neon
const pool = new Pool({
  connectionString: "postgresql://neondb_owner:npg_ZPsqD6AG5OVK@ep-quiet-base-a9vxlc7n-pooler.gwc.azure.neon.tech/Media-and-Digital-Event?sslmode=require&channel_binding=require",
  ssl: { rejectUnauthorized: false }
});
pool.query("SELECT NOW()")
  .then(res => console.log("⏰ Neon time:", res.rows[0]))
  .catch(err => console.error("❌ Neon query error:", err));

app.use(express.static("public"));

let clicks = {};   // تعداد کلیک هر کاربر { socketId: count }
let order = [];    // ترتیب بلوک‌ها برای آشکارسازی
let revealed = 0;
let TOTAL = 0;
let cols = 0;
let rows = 0;

let imageDataURL = null;

function shuffle(arr){
  for(let i=arr.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [arr[i],arr[j]]=[arr[j],arr[i]];
  }
  return arr;
}

function newOrder(total){
  order = Array.from({length: total}, (_, i)=>i);
  shuffle(order);
}

io.on("connection", socket => {
  clicks[socket.id] = 0;

  // وقتی کاربر کلیک می‌کنه
  socket.on("click", () => {
    clicks[socket.id] = (clicks[socket.id] || 0) + 1;
    revealed++;
    io.emit("reveal", { revealed });

    if(revealed >= TOTAL){
      // پیدا کردن برنده
      let maxClicks = 0, winner = null;
      for(const [id, count] of Object.entries(clicks)){
        if(count > maxClicks){
          maxClicks = count;
          winner = id;
        }
      }
      // فقط به برنده پیام می‌ره
      io.to(winner).emit("winner", { message: "تبریک! شما بیشترین تعداد کلیک را داشتید 🎉" });
    }
  });

  // شروع دوباره
  socket.on("reset", () => {
    clicks = {};
    revealed = 0;
    if(TOTAL>0) newOrder(TOTAL);
    io.emit("reset", { order, revealed });
  });

  // دریافت تصویر
  socket.on("setImage", dataUrl => {
    if(typeof dataUrl==="string" && dataUrl.startsWith("data:image/")){
      imageDataURL = dataUrl;
      io.emit("image", { image: imageDataURL });
    }
  });

  // وقتی کلاینت می‌خواد state اولیه
  socket.on("getState", () => {
    socket.emit("init", { cols, rows, order, revealed, image: imageDataURL, total: TOTAL });
  });

  // وقتی کلاینت اندازه تصویر رو فرستاد
  socket.on("setSize", ({c, r})=>{
    cols = c; rows = r;
    TOTAL = cols*rows;
    newOrder(TOTAL);
    io.emit("sizeSet", { cols, rows, total: TOTAL });
  });

  socket.on("disconnect", () => {
    delete clicks[socket.id];
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
