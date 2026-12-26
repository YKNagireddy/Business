import React, {
  useEffect,
  useState,
  useCallback,
} from "react";

import "./styles/tokens.css";

import Navbar from "./components/Navbar";
import HeroBanner from "./components/HeroBanner";
import AboutFounder from "./components/AboutFounder";
import Achievements from "./components/Achievements";
import Companies from "./components/Companies";
// import Statistics from "./components/Statistics";
import BusinessMembers from "./components/BusinessMembers";
import Testimonials from "./components/Testimonials";
import ContactSection from "./components/ContactSection";
import Footer from "./components/Footer";

import { AuthProvider } from "./Context/AuthContext";

import MetroLabs from "./Assets/Metrolabs.webp";
import Bhokta from "./Assets/bhokta.webp";
import Halini from "./Assets/HaliniNexes.webp"
import ABC from "./Assets/ABCReality.webp"
import Ocian from "./Assets/ocian oversis.webp"
import SRN from "./Assets/SRN paper products.webp"
import Flexi from "./Assets/flexi fee.webp"
import Santhosh1 from "./Assets/santhosh.webp";
import Santhosh2 from "./Assets/santhoshm.webp";
import Santhosh3 from "./Assets/santhosh1.webp";
import shooting from "./Assets/Theshootingspot.webp"
import vyapara from "./Assets/vyaparamithra.webp"

import { getAllPersons } from "./Api/index.js";

// Hero slideshow images (each shown for 5 seconds)
const heroPortraits = [Santhosh1, Santhosh3, Santhosh2];

const flattenPersons = (persons) =>
  persons.map((person) => ({
    id: person._id,
    src: person.profileImage,
    name: person.name,
    phone: person.phone,
    email: person.email,

    companies: (
      person.companies || []
    ).map((c) => ({
      id: c._id,
      companyName: c.companyName,
      category: c.category,
      keywords: c.keywords || [],
      logoUrl: c.logoUrl,
    })),
  }));

function AppContent() {
  const [businessItems, setBusinessItems] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [loadError, setLoadError] =
    useState("");

  const fetchMembers = useCallback(
    async () => {
      try {
        setLoading(true);
        setLoadError("");

        const res =
          await getAllPersons();

        const persons =
          res?.data || [];

        setBusinessItems(
          flattenPersons(persons)
        );
      } catch (err) {
        console.error(
          "Could not load members:",
          err
        );

        setLoadError(
          "Could not load business members. Is the backend running?"
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const companies = [
    {
      name: "SRN paper products",
      logo: SRN,
      tagline:
        " Manufacturers of Corrugated Products",
    },
    {
      name: "MetroLabs",
      logo: MetroLabs,
      tagline:
        "HR services & IT + software solutions",
    },
    {
      name: "Halini",
      logo: Halini,
      tagline:
        "Human IIntelligence. Software Excellence",
    },
    {
      name: "ABC ",
      logo: ABC,
      tagline:
        "A Real estate venture",
    },
    {
      name: "Osian overseas educational consultancy",
      logo: Ocian,
      tagline:
        "Educational consultancy",
    },
    {
      name: "Flexifee",
      logo: Flexi,
      tagline:
        "School fee financing",
    },
    {
      name: "Bhokta",
      logo: Bhokta,
      tagline:
        "Corporate data management",
    },
    {
      name: "The shooting spot",
      logo: shooting,
      tagline: "Resort and venue",
    },
    {
      name: "Vyapara mithra",
      logo: vyapara,
      tagline: "For your business growth",
    },
  ];

  return (
    <div className="bg-white min-h-screen overflow-x-hidden font-body">
      <Navbar />

      <HeroBanner
        portraits={heroPortraits}
      />

      <AboutFounder />

      <Achievements />
      <Companies
        companies={companies}
      /> 

      {loading && (
        <p
          className="
            text-center
            text-slate-soft
            font-body
            py-16
            bg-paper
          "
        >
          Loading members…
        </p>
      )}

      {!loading && loadError && (
        <p
          className="
            text-center
            text-red-600
            font-body
            py-16
            bg-paper
          "
        >
          {loadError}
        </p>
      )}

      {!loading &&
        !loadError && (
          <BusinessMembers
            otherBusinessItems={
              businessItems
            }
          />
        )}

      <Testimonials />

      <ContactSection />

      <Footer />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;