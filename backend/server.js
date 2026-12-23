import "dotenv-flow/config";
if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set");
}
console.log("PORT:", process.env.PORT);
import app from "./src/app.js";
import { config } from "./src/config/config.js";


app.listen(config.PORT, () => {
    console.log(`Server running on port ${config.PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV}`);

});
