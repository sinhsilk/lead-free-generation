import { serveBundledArticle } from "../../_lib/article-bundle.js";
export const onRequestGet = (context) => serveBundledArticle(context, "bn");
export const onRequestHead = (context) => serveBundledArticle(context, "bn");
