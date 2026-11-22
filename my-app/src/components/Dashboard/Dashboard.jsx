import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { supabase } from "../../supabaseClient";

import { useAuth } from "../../context/AuthContext";

function DashBoard() {
  const { user, profile } = useAuth();
  return (
    <>
      <div>
        <h1>Welcome, {profile.full_name}!</h1>
        <p>Email: {user.email}</p>
        <p>Role: {profile.role}</p>
      </div>
    </>
  );
}
export default DashBoard;
