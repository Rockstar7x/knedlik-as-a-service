import { ImageResponse } from 'next/og';

export const alt = 'Knedlík as a Service: AI weekly meal planner';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Preview shown when a link to the app is shared (Discord, Messenger, …).
// Colours follow the app's warm theme.
export default function OpengraphImage() {
	return new ImageResponse(
		<div
			style={{
				width: '100%',
				height: '100%',
				display: 'flex',
				flexDirection: 'column',
				justifyContent: 'center',
				padding: 80,
				background: '#fbf6f0',
				color: '#3b2a20'
			}}
		>
			<div style={{ fontSize: 36, color: '#b5532f', fontWeight: 600 }}>
				KaaS
			</div>
			<div style={{ fontSize: 84, fontWeight: 700, marginTop: 16 }}>
				Knedlík as a Service
			</div>
			<div style={{ fontSize: 38, marginTop: 28, color: '#6b5a4e' }}>
				AI plans your week of meals and writes one shopping list.
			</div>
		</div>,
		size
	);
}
