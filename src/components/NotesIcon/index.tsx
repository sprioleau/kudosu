import { BsPencil, BsPencilFill } from "react-icons/bs";
import useGameStore from "@/store";

const NotesIcon = () => {
  const notesModeActive = useGameStore((s) => s.notesModeActive);
  const notesLabel = notesModeActive ? "On" : "";

  return (
    <div
      className="data-icon"
      data-icon-data={notesModeActive}
      data-icon-label={notesLabel}
    >
      {notesModeActive ? <BsPencilFill /> : <BsPencil />}
    </div>
  );
};

export default NotesIcon;
