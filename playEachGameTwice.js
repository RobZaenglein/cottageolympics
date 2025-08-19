class PlayEachGameTwiceScheduler {
    constructor(teams, games) {
        this.teams = teams;
        this.games = games;
    }

    generateMatchups() {
        const matchups = [];
        
        // First ensure each team plays each other exactly once (like playEachTeamOnce)
        for (let i = 0; i < this.teams.length; i++) {
            for (let j = i + 1; j < this.teams.length; j++) {
                matchups.push({
                    teams: [this.teams[i], this.teams[j]],
                    game: null,
                    round: null,
                    required: true // Mark these as required matchups
                });
            }
        }

        // Calculate how many additional matchups we need for playing each game twice
        const totalGamesNeeded = this.teams.length * this.games.length * 2;
        const additionalMatchupsNeeded = totalGamesNeeded - matchups.length;
        
        // Add additional matchups, trying to distribute them evenly
        const teamPairCounts = {};
        this.teams.forEach(team1 => {
            teamPairCounts[team1] = {};
            this.teams.forEach(team2 => {
                teamPairCounts[team1][team2] = 0;
            });
        });

        // Count existing matchups
        matchups.forEach(m => {
            const [team1, team2] = m.teams;
            teamPairCounts[team1][team2]++;
            teamPairCounts[team2][team1]++;
        });

        // Add remaining matchups
        for (let i = 0; i < additionalMatchupsNeeded; i++) {
            // Find the pair of teams with the fewest matchups
            let minPairs = [];
            let minCount = Infinity;
            
            for (let team1 of this.teams) {
                for (let team2 of this.teams) {
                    if (team1 >= team2) continue; // Avoid duplicates and self-matches
                    
                    const count = teamPairCounts[team1][team2];
                    if (count < minCount) {
                        minCount = count;
                        minPairs = [[team1, team2]];
                    } else if (count === minCount) {
                        minPairs.push([team1, team2]);
                    }
                }
            }
            
            // Randomly select one of the pairs with minimum count
            const [team1, team2] = minPairs[Math.floor(Math.random() * minPairs.length)];
            
            matchups.push({
                teams: [team1, team2],
                game: null,
                round: null,
                required: false
            });
            
            teamPairCounts[team1][team2]++;
            teamPairCounts[team2][team1]++;
        }
        
        return this.shuffleArray(matchups);
    }

    assignGames(matchups, teamGameCounts) {
        // First assign games to required matchups (one per team pair)
        const requiredMatchups = matchups.filter(m => m.required);
        const additionalMatchups = matchups.filter(m => !m.required);
        
        // First ensure each team plays each game at least once
        for (const game of this.games) {
            const teamsNeedingGame = this.teams.filter(team => 
                teamGameCounts[team].byGame[game] === 0
            );
            
            while (teamsNeedingGame.length >= 2) {
                const matchupIndex = requiredMatchups.findIndex(m => 
                    !m.game && 
                    teamsNeedingGame.includes(m.teams[0]) && 
                    teamsNeedingGame.includes(m.teams[1])
                );
                
                if (matchupIndex === -1) break;
                
                const matchup = requiredMatchups[matchupIndex];
                const [team1, team2] = matchup.teams;
                
                matchup.game = game;
                teamGameCounts[team1].byGame[game]++;
                teamGameCounts[team2].byGame[game]++;
                teamGameCounts[team1].total++;
                teamGameCounts[team2].total++;
                
                teamsNeedingGame.splice(teamsNeedingGame.indexOf(team1), 1);
                teamsNeedingGame.splice(teamsNeedingGame.indexOf(team2), 1);
            }
        }
        
        // Then use remaining matchups to ensure each team plays each game twice
        const allMatchups = [...requiredMatchups, ...additionalMatchups];
        
        for (const game of this.games) {
            const teamsNeedingGame = this.teams.filter(team => 
                teamGameCounts[team].byGame[game] < 2
            );
            
            while (teamsNeedingGame.length >= 2) {
                const matchupIndex = allMatchups.findIndex(m => 
                    !m.game && 
                    teamsNeedingGame.includes(m.teams[0]) && 
                    teamsNeedingGame.includes(m.teams[1])
                );
                
                if (matchupIndex === -1) break;
                
                const matchup = allMatchups[matchupIndex];
                const [team1, team2] = matchup.teams;
                
                matchup.game = game;
                teamGameCounts[team1].byGame[game]++;
                teamGameCounts[team2].byGame[game]++;
                teamGameCounts[team1].total++;
                teamGameCounts[team2].total++;
                
                if (teamGameCounts[team1].byGame[game] >= 2) {
                    teamsNeedingGame.splice(teamsNeedingGame.indexOf(team1), 1);
                }
                if (teamGameCounts[team2].byGame[game] >= 2) {
                    teamsNeedingGame.splice(teamsNeedingGame.indexOf(team2), 1);
                }
            }
        }
        
        return allMatchups;
    }

    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
}
