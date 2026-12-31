import { serveBundledArticle } from "../../_lib/article-bundle.js";
export const onRequestGet = (context) => serveBundledArticle(context, "hi");
export const onRequestHead = (context) => serveBundledArticle(context, "hi");
