import { serveBundledArticle } from "../../_lib/article-bundle.js";
export const onRequestGet = (context) => serveBundledArticle(context, "id");
export const onRequestHead = (context) => serveBundledArticle(context, "id");
