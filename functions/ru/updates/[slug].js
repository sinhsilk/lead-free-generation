import { serveBundledArticle } from "../../_lib/article-bundle.js";
export const onRequestGet = (context) => serveBundledArticle(context, "ru");
export const onRequestHead = (context) => serveBundledArticle(context, "ru");
