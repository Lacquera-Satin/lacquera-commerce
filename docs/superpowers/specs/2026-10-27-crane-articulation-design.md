# Correct the crane to articulate by part

The owner clarified that the required effect is relative movement of individual crane parts, not rigid movement of the whole mark. The previous v38 restoration retained global pointer rotation and a small wing-Z displacement, so it did not meet this requirement. Keep the silhouette, backdrop, paper, lighting, click/unfold/skip/replay and all customer pages. Add actual crease-hinge articulation to the existing WebGL mesh.

Seven rigid paper panels each receive a rotation about their own crease with distinct pointer coefficients and small phase-offset idle breathing. Use head local hinge followed by the neck parent transform so the head remains attached. Update normals with the same rotations for real lighting. Keep the overall idle position and camera orientation fixed with respect to pointer/time; move the light as before. Blend all articulated matrices to identity during the first part of the existing unfolding transition so the card continues to join smoothly.

Compute only seven 4x4 matrices on CPU per frame, upload them as uniforms, and transform vertices/normals in the existing WebGL vertex shader. Preserve original unarticulated mesh/UVs and fragment material shader. No new animation dependency, particle effect or backend. Reduced motion renders the neutral still shape. Existing fallback and resource lifecycle remain.

Verify every panel has relative movement, hinge endpoints stay fixed, rigid edges keep their length, the head follows the neck, different phase motion changes relative pose, pointer changes matrices rather than overall camera, normals change with panels, neutral pose on reduced motion/unfold. Actual GPU browser compile/render at four widths and extreme pointer positions. Local preview/draft PR only.
