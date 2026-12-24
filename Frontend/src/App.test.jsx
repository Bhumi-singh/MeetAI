import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import LandingPage from "./pages/landing.jsx";
import { MemoryRouter } from "react-router-dom";

describe("MeetAI Landing Page", () => {
    it("renders the landing page successfully", () => {
        const { container } = render(
            <MemoryRouter>
                <LandingPage />
            </MemoryRouter>
        );

        expect(container.firstElementChild)
            .toBeInTheDocument();
    });
});