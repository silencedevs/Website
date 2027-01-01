import type { APIRoute } from 'astro';
import { gamePictures } from '../../../lib/game-pictures';

export const getStaticPaths = () => gamePictures.map(({ file, picture }) => ({ params: { file }, props: { picture } }));

export const GET: APIRoute = ({ props }) => new Response(new Uint8Array(props.picture), { headers: { 'Content-Type': 'image/webp' } });
