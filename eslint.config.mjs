import { FlatCompat } from '@eslint/eslintrc';
import { fileURLToPath } from 'node:url';
const compat=new FlatCompat({baseDirectory:fileURLToPath(new URL('.',import.meta.url))});
const config=[{ignores:['.local-tools/**','.next/**','node_modules/**','next-env.d.ts']},...compat.extends('next/core-web-vitals','next/typescript'),{files:['**/*.cjs'],rules:{'@typescript-eslint/no-require-imports':'off'}},{rules:{'@typescript-eslint/no-explicit-any':'error','@typescript-eslint/no-unused-vars':['warn',{argsIgnorePattern:'^_',varsIgnorePattern:'^_'}]}}];
export default config;
