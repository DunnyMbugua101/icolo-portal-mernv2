import { createContext, useContext, useEffect, useState } from "react";
import api from "../api.js";

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadUsers() {
    const { data } = await api.get("/users");
    setUsers(data);
    return data;
  }

  useEffect(() => {
    (async () => {
      try {
        const data = await loadUsers();
        const savedId = localStorage.getItem("icolo_user_id");
        const found = data.find((u) => u._id === savedId);
        if (found) setUser(found);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  function selectUser(u) {
    setUser(u);
    if (u) localStorage.setItem("icolo_user_id", u._id);
    else localStorage.removeItem("icolo_user_id");
  }

  async function createUser(payload) {
    const { data } = await api.post("/users", payload);
    await loadUsers();
    selectUser(data);
    return data;
  }

  return (
    <UserContext.Provider
      value={{ users, user, loading, loadUsers, selectUser, createUser }}
    >
      {children}
    </UserContext.Provider>
  );
}

export const useUser = () => useContext(UserContext);
