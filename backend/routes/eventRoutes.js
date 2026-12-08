import { Router } from "express";
import { getActiveEvents, getEventById } from "../controllers/eventController.js";

const router = Router();

router.get("/", getActiveEvents);
router.get("/:id", getEventById);

export default router;
