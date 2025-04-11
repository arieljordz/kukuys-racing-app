import React, { useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import NavigationBar from "./NavigationBar";
import { toast } from "react-toastify";
import KukuysRace from "./KukuysRace";

function Home() {
    const [refreshKey, setRefreshKey] = useState(0);

    const handleRefresh = () => {
      setRefreshKey(prev => prev + 1); // triggers re-render in KukuysRace
    };

  return (
    <div>
      {/* Pass the refresh function to NavigationBar */}
      <NavigationBar onRefresh={handleRefresh} />

      {/* Pass a key to force re-mounting when refreshKey changes */}
      <KukuysRace refreshKey={refreshKey} />
    </div>
  );
}

export default Home;
