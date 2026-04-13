# AI 对话应用（前后端分离）

技术栈：
- 前端：React + TypeScript
- 后端：Node.js + Express（TypeScript）+ JWT
- 部署：Docker（docker-compose）
- 数据库：MongoDB（存储对话历史）

在项目根目录执行：
docker exec -it ai_chat_mongo mongosh

进入后：
show dbs
use ai_chat
show collections
db.conversations.find().pretty()

只看最新几条会话：
db.conversations.find({}, { userId: 1, sessionId: 1, messages: 1, updatedAt: 1 }).sort({ updatedAt: -1 }).limit(5).pretty()

看用户表：
db.users.find({}, { username: 1, email: 1, role: 1, createdAt: 1 }).pretty()


## 启动方式（Docker）

1. 配置环境变量（根目录 `.env`）：
  
   - `ADMIN_EMAILS`（可选，逗号分隔）：**仅**这些邮箱对应的账号为管理员；登录或调用 `GET /api/auth/me` 时会与数据库角色对齐，非列表内邮箱会被降级为普通用户。
2. 构建并启动：
   - `docker compose down`
   - `docker compose up --build`
3. 访问：
   - 前端：`http://localhost:8080`
   - 后端健康检查：`http://localhost:8081/health`

