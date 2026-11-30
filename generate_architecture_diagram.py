"""
Script to generate a presentation-grade, ultra-high-resolution (300 DPI)
System Architecture Diagram for the FitWit project to be pasted directly into PowerPoint.
"""

import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.patches import FancyBboxPatch, ArrowStyle

def create_diagram(output_path="fitwit_future_architecture.png"):
    fig = plt.figure(figsize=(12, 7.5), dpi=300)
    ax = fig.add_subplot(111)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis("off")

    # Background
    bg = FancyBboxPatch((0.5, 0.5), 99, 99, boxstyle="square,pad=0",
                        facecolor="#FAFBFC", edgecolor="#D0D7DE", linewidth=1.5)
    ax.add_patch(bg)

    # Header Banner
    header = FancyBboxPatch((2, 88), 96, 9.5, boxstyle="round,pad=0.5,rounding_size=1.2",
                            facecolor="#0D1117", edgecolor="#30363D", linewidth=1)
    ax.add_patch(header)
    ax.text(50, 93.5, "FITWIT NEXT-GEN 3D & REAL-TIME VIRTUAL TRY-ON ARCHITECTURE",
            ha="center", va="center", color="#F0883E", fontsize=14, fontweight="bold", fontfamily="sans-serif")
    ax.text(50, 90, "End-to-End Pipeline: Live Stream Perception -> Parametric 3D Mesh -> Neural Fabric Draping -> AI Fit Engine",
            ha="center", va="center", color="#8B949E", fontsize=8.5, fontfamily="sans-serif")

    # Helper function to create module cards
    def draw_card(x, y, w, h, title, items, badge_color="#58A6FF", border_color="#D0D7DE", bg_color="#FFFFFF", title_color="#0969DA"):
        card = FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.5,rounding_size=1.5",
                              facecolor=bg_color, edgecolor=border_color, linewidth=1.5)
        ax.add_patch(card)
        # Header bar
        hbar = FancyBboxPatch((x, y + h - 4.5), w, 4.5, boxstyle="round,pad=0.2,rounding_size=1.0",
                              facecolor=border_color, edgecolor="none", alpha=0.15)
        ax.add_patch(hbar)
        
        # Badge circle
        badge = plt.Circle((x + 2.5, y + h - 2.25), 1.0, color=badge_color)
        ax.add_patch(badge)
        
        # Title
        ax.text(x + 4.5, y + h - 2.25, title, ha="left", va="center",
                color=title_color, fontsize=10, fontweight="bold", fontfamily="sans-serif")
        
        # Items list
        line_y = y + h - 7.5
        for item in items:
            ax.text(x + 2.5, line_y, "* " + item[0], ha="left", va="center",
                    color="#24292F", fontsize=8.5, fontweight="semibold", fontfamily="sans-serif")
            if len(item) > 1 and item[1]:
                ax.text(x + 4.5, line_y - 2.5, item[1], ha="left", va="center",
                        color="#57606A", fontsize=7.2, fontfamily="sans-serif")
                line_y -= 5.2
            else:
                line_y -= 3.8

    # --- COLUMN 1: Inputs ---
    draw_card(
        x=2, y=36, w=17, h=48,
        title="1. INPUT SOURCES",
        items=[
            ("Live Video Stream", "Webcam / Mobile 60 FPS"),
            ("3D Garment CAD", "Meshes & Textures"),
            ("User Metadata", "Height & Fit Preference"),
            ("Skin Tone Matrix", "Lighting Color Profile")
        ],
        badge_color="#2DA44E", border_color="#A2D9AB", bg_color="#F6FEF9", title_color="#1A7F37"
    )

    # --- COLUMN 2: Real-time CV & Perception ---
    draw_card(
        x=22, y=36, w=22, h=48,
        title="2. REAL-TIME AI VISION",
        items=[
            ("MediaPipe 3D Pose", "33 Keypoints Tracking"),
            ("Selfie Segmentation", "Neural Person Parsing"),
            ("Depth & Joint Vector", "Relative Z-depth & Tilt"),
            ("Forearm Occlusion", "Hand/Arm Depth Layers")
        ],
        badge_color="#0969DA", border_color="#80B5EA", bg_color="#F0F7FF", title_color="#0969DA"
    )

    # --- COLUMN 3: 3D Body & Cloth Simulation ---
    draw_card(
        x=47, y=36, w=24, h=48,
        title="3. 3D DRAPING & PHYSICS",
        items=[
            ("SMPL Body Mesh", "Parametric 3D Avatar"),
            ("Piecewise TPS Warp", "Non-Rigid Surface Fit"),
            ("Cloth Physics Sim", "Stiffness, Drape & Wrinkles"),
            ("Lighting & Shadows", "Ambient Contact Occlusion")
        ],
        badge_color="#8250DF", border_color="#D1B8F5", bg_color="#F9F6FE", title_color="#6639BA"
    )

    # --- COLUMN 4: Interactive Output ---
    draw_card(
        x=74, y=36, w=24, h=48,
        title="4. INTERACTIVE AR",
        items=[
            ("30+ FPS Live Try-On", "Zero Latency AR Mirror"),
            ("Dynamic Movement", "Arms & Torso Following"),
            ("Instant Outfit Swap", "Real-Time Layer Cache"),
            ("360° Multi-Angle View", "Multi-Axis Rotation")
        ],
        badge_color="#CF222E", border_color="#FF8182", bg_color="#FFF8F8", title_color="#A40E26"
    )

    # --- BOTTOM ROW: AI Intelligence Engines ---
    intel_bg = FancyBboxPatch((2, 10), 96, 22, boxstyle="round,pad=0.5,rounding_size=1.5",
                              facecolor="#F6F8FA", edgecolor="#D0D7DE", linewidth=1.5)
    ax.add_patch(intel_bg)
    ax.text(50, 29, "FITWIT AI INTELLIGENCE & RECOMMENDATION ENGINE",
            ha="center", va="center", color="#24292F", fontsize=10.5, fontweight="bold", fontfamily="sans-serif")

    # Sub-card A: Size & Fit Engine
    sub_a = FancyBboxPatch((4, 12), 43, 14, boxstyle="round,pad=0.3,rounding_size=1.0",
                           facecolor="#FFFFFF", edgecolor="#B4D7FE", linewidth=1.2)
    ax.add_patch(sub_a)
    ax.text(6, 23.5, "A. Biomechanical Size & Fit Recommendation",
            color="#0969DA", fontsize=8.8, fontweight="bold", fontfamily="sans-serif")
    ax.text(6, 19.5, "* Calibrated Anthropometrics (Nose-Ankle & Torso Ratios)",
            color="#24292F", fontsize=7.5, fontfamily="sans-serif")
    ax.text(6, 16.5, "* Garment Ease Delta Analysis (Chest, Waist, Shoulders)",
            color="#57606A", fontsize=7.2, fontfamily="sans-serif")
    ax.text(6, 13.5, "* Hysteresis Engine: Prevents XS/S/M size flickering",
            color="#57606A", fontsize=7.2, fontfamily="sans-serif")

    # Sub-card B: Color & Fashion Styling
    sub_b = FancyBboxPatch((53, 12), 43, 14, boxstyle="round,pad=0.3,rounding_size=1.0",
                           facecolor="#FFFFFF", edgecolor="#FED3A2", linewidth=1.2)
    ax.add_patch(sub_b)
    ax.text(55, 23.5, "B. AI Color & Personal Fashion Stylist",
            color="#BF5600", fontsize=8.8, fontweight="bold", fontfamily="sans-serif")
    ax.text(55, 19.5, "* Fitzpatrick Skin-Tone Clustering & Palette Matching",
            color="#24292F", fontsize=7.5, fontfamily="sans-serif")
    ax.text(55, 16.5, "* Weather & Season Context (Temperature & Occasion)",
            color="#57606A", fontsize=7.2, fontfamily="sans-serif")
    ax.text(55, 13.5, "* Cross-Sell Outfit Harmonization & Wardrobe Sync",
            color="#57606A", fontsize=7.2, fontfamily="sans-serif")

    # --- Arrows Between Columns ---
    def draw_arrow(x1, y1, x2, y2):
        ax.annotate("", xy=(x2, y2), xytext=(x1, y1),
                    arrowprops=dict(arrowstyle="-|>", lw=2, color="#0969DA",
                                    mutation_scale=14, connectionstyle="arc3,rad=0"))

    draw_arrow(19.5, 60, 21.5, 60)
    draw_arrow(44.5, 60, 46.5, 60)
    draw_arrow(71.5, 60, 73.5, 60)

    # Vertical connectors down to intelligence engine
    ax.annotate("", xy=(25, 32.5), xytext=(33, 35.5),
                arrowprops=dict(arrowstyle="-|>", lw=1.5, color="#8250DF",
                                mutation_scale=10, connectionstyle="angle,angleA=-90,angleB=0,rad=3"))
    ax.annotate("", xy=(75, 32.5), xytext=(85, 35.5),
                arrowprops=dict(arrowstyle="<|-", lw=1.5, color="#BF5600",
                                mutation_scale=10, connectionstyle="angle,angleA=0,angleB=90,rad=3"))

    # Bottom Footer
    ax.text(50, 4.5, "Designed for FitWit: Live Camera Tracking (MediaPipe) + 3D Neural Fitting + Biomechanical Sizing",
            ha="center", va="center", color="#57606A", fontsize=7.5, fontstyle="italic", fontfamily="sans-serif")

    plt.tight_layout()
    plt.savefig(output_path, dpi=300, bbox_inches="tight", facecolor="white")
    plt.close()
    print(f"Diagram successfully saved to {output_path}")

if __name__ == "__main__":
    create_diagram("frontend/public/fitwit_future_architecture.png")
    create_diagram("fitwit_future_architecture.png")
