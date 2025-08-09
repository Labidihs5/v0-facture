export default function SwitchCameraIcon(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={props.className} // Utiliser la classe pour définir la taille, couleur, etc.
      width="24"
      height="24"
    >
      <path d="M16 17l4-4-4-4M8 7L4 11l4 4M21 12H3" />
    </svg>
  );
}
