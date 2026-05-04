import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import SkillCard from "../components/SkillCard";
import api from "../services/api";

export default function Skills() {
  const [skills, setSkills] = useState([]);
  const [favorites, setFavorites] = useState(new Set());
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [sort, setSort] = useState("newest");
  const [categories, setCategories] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const s = params.get("search");
    if (s) setQuery(s);
    api.get("/categories/").then((r) => setCategories(r.data)).catch(() => {});
    api.get("/favorites/").then((r) => {
      setFavorites(new Set(r.data.map((f) => f.skill_id)));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    fetchSkills();
  }, [query, category, level, sort]);

  const fetchSkills = async () => {
    setLoading(true);
    try {
      const params = { sort };
      if (query) params.search = query;
      if (category) params.category = category;
      if (level) params.level = level;
      const res = await api.get("/skills/", { params });
      setSkills(res.data || []);
    } catch {
      setMessage("Unable to load skills");
    } finally {
      setLoading(false);
    }
  };

  const enrollSkill = async (skillId) => {
    try {
      await api.post(`/skills/${skillId}/enroll/`);
      setMessage("✅ Enrollment successful!");
      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not enroll. Please login.");
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const saveFavorite = async (skillId) => {
    try {
      await api.post(`/favorites/`, { skill_id: skillId });
      setFavorites((prev) => new Set([...prev, skillId]));
      setMessage("♥ Saved to favorites!");
      setTimeout(() => setMessage(""), 2500);
    } catch {
      setMessage("Unable to save favorite");
      setTimeout(() => setMessage(""), 2500);
    }
  };

  const removeFavorite = async (skillId) => {
    try {
      await api.delete(`/favorites/${skillId}/remove/`);
      setFavorites((prev) => { const s = new Set(prev); s.delete(skillId); return s; });
    } catch { }
  };

  return (
    <Layout>
      <div className="section-title">
        <h2>Explore Skills</h2>
        <p>Search by category or level, review skill paths, and enroll directly.</p>
      </div>

      <div className="toolbar-row">
        <input
          className="topbar-search toolbar-input"
          placeholder="Search skills..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
          {["Development","Design","Communication","Career","Data","Marketing","Business"].map((c) =>
            !categories.includes(c) && <option key={c}>{c}</option>
          )}
        </select>
        <select value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="">All Levels</option>
          <option>Beginner</option>
          <option>Intermediate</option>
          <option>Advanced</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Newest</option>
          <option value="popular">Most Popular</option>
          <option value="rating">Top Rated</option>
        </select>
      </div>

      {message && <div className="toast-msg">{message}</div>}

      {loading ? (
        <div className="loading-grid">
          {[1,2,3,4,5,6].map((i) => <div key={i} className="skill-card-skeleton"></div>)}
        </div>
      ) : (
        <div className="grid three top-space">
          {skills.length ? (
            skills.map((skill) => (
              <SkillCard
                key={skill.id}
                skill={skill}
                onEnroll={enrollSkill}
                onFavorite={saveFavorite}
                onUnfavorite={removeFavorite}
                isFavorite={favorites.has(skill.id)}
              />
            ))
          ) : (
            <div className="panel-card empty-state">
              <h3>No skills found</h3>
              <p>Try adjusting your filters or add a new skill.</p>
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}
