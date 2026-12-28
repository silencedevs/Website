import type { APIRoute } from 'astro';
import { previews } from '../../lib/previews';

export const getStaticPaths = () => previews.map(({ file, picture }) => ({ params: { file }, props: { picture } }));

export const GET: APIRoute = ({ props }) => new Response(new Uint8Array(props.picture), { headers: { 'Content-Type': 'image/jpeg' } });
