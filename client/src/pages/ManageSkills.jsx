import { useNavigate } from "react-router-dom";
import { useEffect } from "react";

export default function ManageSkills() {
  const navigate = useNavigate();
  useEffect(() => { navigate("/mentor"); }, []);
  return null;
}
