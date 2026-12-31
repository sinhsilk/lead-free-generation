import { serveBundledArticle } from "../../_lib/article-bundle.js";
export const onRequestGet = (context) => serveBundledArticle(context, "ur");
export const onRequestHead = (context) => serveBundledArticle(context, "ur");
