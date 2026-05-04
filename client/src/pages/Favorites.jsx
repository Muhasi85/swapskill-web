import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import SkillCard from "../components/SkillCard";
import api from "../services/api";

export default function Favorites() {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/favorites/").then((r) => setFavorites(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const remove = async (skillId) => {
    await api.delete(`/favorites/${skillId}/remove/`).catch(() => {});
    setFavorites((prev) => prev.filter((f) => f.skill_id !== skillId));
  };

  return (
    <Layout>
      <div className="section-title">
        <h2>♥ My Favorites</h2>
        <p>Skills you've saved for later. Pick up where you left off.</p>
      </div>

      {loading ? (
        <p className="empty-hint">Loading...</p>
      ) : favorites.length === 0 ? (
        <div className="panel-card empty-state">
          <h3>No favorites yet</h3>
          <p>Browse skills and tap ♡ to save them here.</p>
        </div>
      ) : (
        <div className="grid three top-space">
          {favorites.map((f) => (
            <SkillCard
              key={f.id}
              skill={f.skill_data}
              isFavorite={true}
              onUnfavorite={remove}
            />
          ))}
        </div>
      )}
    </Layout>
  );
}
